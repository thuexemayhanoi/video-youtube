#!/usr/bin/env node
// Cine3D V2 assembler: joins the checkpointed parts of every chunk into one video WITHOUT re-encoding.
//   node tools/assemble_v2.mjs <film.json> <chunkDir> [<chunkDir> …] [--out build/<id>.mp4] [--frames N] [--allow-reencode]
// Checks, in order: every part has a valid .ok (frames + sha256), parts are contiguous from frame 0 (or --from) with no gap or
// overlap, all parts share one codec contract (codec, profile, level, size, pix_fmt, frame rate, time base, colour tags) and
// byte-identical H.264 headers (avcC extradata). Then: concat demuxer + -c copy, and the result is probed for its frame count.
// If the headers differ (a part made by another encoder build) it stops, or with --allow-reencode joins by one re-encode instead.
// Output defaults to <film dir>/build/<id>.mp4 so `python tools/audio.py mix <film.json>` muxes the sound with -c:v copy.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFileSync, spawnSync } from 'node:child_process';

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const flag = k => argv.includes('--' + k);
const vals = new Set(['out', 'frames', 'from'].map(k => argv.indexOf('--' + k)).filter(i => i >= 0).map(i => argv[i + 1]));
const pos = argv.filter(a => !a.startsWith('--') && !vals.has(a));
const film = pos[0], dirs = pos.slice(1);
if (!film || !dirs.length) { console.error('usage: assemble_v2.mjs <film.json> <chunkDir>… [--out file.mp4] [--frames N] [--allow-reencode]'); process.exit(2); }
const F = JSON.parse(fs.readFileSync(film, 'utf8'));
const out = path.resolve(opt('out', path.join(path.dirname(path.resolve(film)), 'build', `${F.id}.mp4`))); fs.mkdirSync(path.dirname(out), { recursive: true });
const fail = (m, code = 1) => { console.error('assemble: ' + m); process.exit(code); };
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const probe = (f, extra = []) => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', ...extra, '-show_streams', '-of', 'json', f], { maxBuffer: 64 << 20 }).toString()).streams[0];

// ---- collect parts
const parts = [];
for (const d of dirs) for (const n of fs.readdirSync(d)) {
  if (!/^part_\d+\.mp4$/.test(n)) continue;
  const f = path.resolve(d, n); let ok; try { ok = JSON.parse(fs.readFileSync(f + '.ok', 'utf8')); } catch { fail(`${f}: no checkpoint marker (.ok) - part unfinished, re-run its chunk`); }
  if (sha(f) !== ok.sha256) fail(`${f}: sha256 mismatch - damaged part, delete it and re-run its chunk`);
  parts.push({ f, ...ok });
}
if (!parts.length) fail('no parts found');
parts.sort((a, b) => a.f0 - b.f0);
const fps = parts[0].fps, from = +opt('from', 0);
if (parts.some(p => p.fps !== fps || p.profile !== parts[0].profile)) fail('parts mix frame rates or profiles');
let at = from; for (const p of parts) { if (p.f0 !== at) fail(p.f0 > at ? `gap: frames ${at}..${p.f0} missing` : `overlap at frame ${p.f0} (${p.f})`); at = p.f1; }
const want = +opt('frames', Math.round(F.dur * fps)); if (at - from !== want && !flag('partial')) fail(`have frames ${from}..${at}, film needs ${want} (pass --partial to join anyway)`);

// ---- codec contract + headers
const KEYS = ['codec_name', 'profile', 'level', 'width', 'height', 'pix_fmt', 'r_frame_rate', 'time_base', 'color_range', 'color_space', 'color_primaries', 'color_transfer', 'extradata'];
const ref = probe(parts[0].f, ['-show_data']); let same = true;
const sig = s => KEYS.map(k => k === 'extradata' ? crypto.createHash('md5').update(String(s.extradata || '')).digest('hex') : s[k]).join('|');
const refSig = sig(ref);
for (const p of parts.slice(1)) { const s = sig(probe(p.f, ['-show_data'])); if (s !== refSig) { same = false; console.error(`headers differ: ${p.f}\n  ${s}\n  ${refSig}`); break; } }
const list = out + '.concat.txt';
fs.writeFileSync(list, parts.map(p => `file '${p.f.replace(/'/g, "'\\''")}'\nduration ${((p.f1 - p.f0) / fps).toFixed(6)}`).join('\n') + '\n');
const t0 = Date.now(); let mode;
if (same) {
  mode = 'stream-copy';
  const r = spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-map', '0:v', '-c', 'copy', '-movflags', '+faststart', out], { stdio: 'inherit' });
  if (r.status !== 0) fail('concat copy failed');
} else {
  if (!flag('allow-reencode')) fail('parts were made with different encoder headers: re-render the odd chunk, or pass --allow-reencode (one extra encode)');
  mode = 're-encode';
  const r = spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-map', '0:v', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
    '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', out], { stdio: 'inherit' });
  if (r.status !== 0) fail('concat re-encode failed');
}
fs.rmSync(list, { force: true });
// ---- verify: decodable frame count and duration
const v = probe(out, ['-count_packets']); const n = +v.nb_read_packets;
const rep = { out, mode, parts: parts.length, frames: n, expected: at - from, fps, seconds: +((Date.now() - t0) / 1000).toFixed(2), bytes: fs.statSync(out).size,
  mbps: +(fs.statSync(out).size * 8 / ((at - from) / fps) / 1e6).toFixed(2), profile: parts[0].profile };
if (n !== at - from) fail(`frame count ${n} != ${at - from}: ${JSON.stringify(rep)}`);
// copy the sound events next to the video so tools/audio.py mix finds them (any chunk's events.json: they are per film)
const ev = dirs.map(d => path.join(d, 'events.json')).find(f => fs.existsSync(f)); if (ev) fs.copyFileSync(ev, path.join(path.dirname(out), 'events.json'));
fs.writeFileSync(out.replace(/\.mp4$/, '') + '.assemble.json', JSON.stringify(rep, null, 1)); console.log(JSON.stringify(rep));
