#!/usr/bin/env node
// Hàng đợi render theo shot — nhiều tác nhân (process/máy/phiên Claude) chạy song song trên cùng thư mục, tiếp tục được khi đứt.
//   node tools/render_queue.mjs plan   <film> --styles stylized,cel [--fps 24] [--size 1920x1080] [--extra 'q=final']
//   node tools/render_queue.mjs work   <film> [--agent A1] [--workers 1] [--only stylized] [--job stylized__S3]
//   node tools/render_queue.mjs status <film>
//   node tools/render_queue.mjs concat <film> --style stylized      → <film>/renders/<style>/video.mp4 (ghép -c copy)
// Trạng thái (checkpoint) nằm trong <film>/renders/jobs/: <id>.lock/ (đang làm, có pid+agent), <id>.done (JSON: giây, khung, tác nhân).
// Mỗi job = một shot của một phong cách: video.mjs với ?style=…&from=…&to=… → renders/<style>/shots/<shot>.mp4
import fs from 'fs'; import path from 'path'; import os from 'os'; import { spawnSync, execFileSync } from 'child_process';

const [cmd, filmArg, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
if (!cmd || !filmArg) { console.error('usage: render_queue.mjs plan|work|status|concat <film-folder> […]'); process.exit(2); }
const FILM = path.resolve(filmArg), R = path.join(FILM, 'renders'), JOBS = path.join(R, 'jobs');
const LIB = process.env.LIB || process.env.LEMO_OPUSCAR_HOME || path.join(os.homedir(), 'lemo-opuscar');
const QFILE = path.join(R, 'queue.json');
fs.mkdirSync(JOBS, { recursive: true });
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const readQ = () => JSON.parse(fs.readFileSync(QFILE, 'utf8'));

if (cmd === 'plan') {
  const tl = JSON.parse(fs.readFileSync(path.join(FILM, 'timeline.json'), 'utf8'));
  const fps = +(opt('--fps', tl.fps || 24)), styles = opt('--styles', 'stylized').split(','), size = opt('--size', '1920x1080'), extra = opt('--extra', '');
  for (const s of tl.shots) for (const t of [s.t0, s.t1]) if (Math.abs(t * fps - Math.round(t * fps)) > 1e-6) { console.error(`shot ${s.id}: ${t}s không rơi đúng khung hình ở ${fps} fps`); process.exit(1); }
  const jobs = [];
  for (const st of styles) for (const s of tl.shots) jobs.push({ id: `${st}__${s.id}`, style: st, shot: s.id, from: s.t0, to: s.t1, frames: Math.round((s.t1 - s.t0) * fps),
    out: path.join('renders', st, 'shots', `${s.id}.mp4`), q: `style=${st}&from=${s.t0}&to=${s.t1}${extra ? '&' + extra : ''}` });
  // shot dài trước: cân tải tốt hơn khi nhiều tác nhân
  jobs.sort((a, b) => styles.indexOf(a.style) - styles.indexOf(b.style) || b.frames - a.frames);
  fs.writeFileSync(QFILE, JSON.stringify({ film: path.basename(FILM), fps, size, created: new Date().toISOString(), jobs }, null, 1));
  console.log(`queue: ${jobs.length} job (${styles.length} phong cách × ${tl.shots.length} shot), ${jobs.reduce((a, j) => a + j.frames, 0)} khung → ${QFILE}`);
}

if (cmd === 'work') {
  const Q = readQ(), agent = opt('--agent', `${os.hostname()}-${process.pid}`), workers = opt('--workers', '1'), only = opt('--only', ''), onlyJob = opt('--job', '');
  const claim = j => {
    const done = path.join(JOBS, j.id + '.done'), lock = path.join(JOBS, j.id + '.lock');
    if (fs.existsSync(done) && fs.existsSync(path.join(FILM, j.out))) return false;
    try { fs.mkdirSync(lock); } catch {
      const pid = +fs.readFileSync(path.join(lock, 'pid'), 'utf8').trim() || 0;
      if (pid && alive(pid)) return false;
      fs.rmSync(lock, { recursive: true, force: true }); try { fs.mkdirSync(lock); } catch { return false; }   // khóa mồ côi: lấy lại
    }
    fs.writeFileSync(path.join(lock, 'pid'), String(process.pid)); fs.writeFileSync(path.join(lock, 'agent'), agent);
    return true;
  };
  let n = 0;
  for (const j of Q.jobs) {
    if (only && !only.split(',').includes(j.style)) continue;
    if (onlyJob && j.id !== onlyJob) continue;
    if (!claim(j)) continue;
    const out = path.join(FILM, j.out); fs.mkdirSync(path.dirname(out), { recursive: true });
    const t0 = Date.now(); console.log(`[${agent}] ▶ ${j.id} (${j.frames} khung)`);
    const r = spawnSync('node', [path.join(LIB, 'core/render/video.mjs'), FILM, '--fps', String(Q.fps), '--workers', workers, '--size', Q.size, '--q', j.q, '--out', out], { stdio: 'inherit', cwd: LIB, env: process.env });
    fs.rmSync(path.join(JOBS, j.id + '.lock'), { recursive: true, force: true });
    if (r.status !== 0) { console.error(`[${agent}] ✗ ${j.id} exit ${r.status}`); continue; }
    const secs = (Date.now() - t0) / 1000;
    fs.writeFileSync(path.join(JOBS, j.id + '.done'), JSON.stringify({ agent, secs: +secs.toFixed(1), frames: j.frames, spf: +(secs / j.frames).toFixed(3), at: new Date().toISOString() }));
    console.log(`[${agent}] ✓ ${j.id} ${secs.toFixed(0)} s (${(secs / j.frames).toFixed(2)} s/khung)`); n++;
  }
  console.log(`[${agent}] hết việc (${n} job)`);
}

if (cmd === 'status') {
  const Q = readQ(); const by = {};
  for (const j of Q.jobs) {
    const b = by[j.style] ??= { total: 0, done: 0, run: 0, frames: 0, secs: 0 }; b.total++;
    const d = path.join(JOBS, j.id + '.done');
    if (fs.existsSync(d)) { const x = JSON.parse(fs.readFileSync(d, 'utf8')); b.done++; b.frames += x.frames; b.secs += x.secs; }
    else if (fs.existsSync(path.join(JOBS, j.id + '.lock'))) b.run++;
  }
  for (const [s, b] of Object.entries(by)) console.log(`${s.padEnd(10)} ${b.done}/${b.total} xong, ${b.run} đang chạy${b.frames ? `, ${(b.secs / b.frames).toFixed(2)} s/khung` : ''}`);
}

if (cmd === 'concat') {
  const Q = readQ(), st = opt('--style'); if (!st) { console.error('--style?'); process.exit(2); }
  const tl = JSON.parse(fs.readFileSync(path.join(FILM, 'timeline.json'), 'utf8'));
  const files = tl.shots.map(s => path.join(FILM, 'renders', st, 'shots', `${s.id}.mp4`));
  const miss = files.filter(f => !fs.existsSync(f)); if (miss.length) { console.error('thiếu shot:\n' + miss.join('\n')); process.exit(1); }
  const list = path.join(FILM, 'renders', st, 'concat.txt'); fs.writeFileSync(list, files.map(f => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'));
  const out = path.join(FILM, 'renders', st, 'video.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out], { stdio: 'inherit' });
  const frames = execFileSync('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', out]).toString().trim();
  console.log(`${out}: ${frames} khung (kỳ vọng ${Math.round(tl.dur * Q.fps)})`);
}
