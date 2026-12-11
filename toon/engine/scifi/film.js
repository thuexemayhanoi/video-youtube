// film.js — Sci-Fi Sitcom Toon episode player: timeline.json (+ lips.json) → render(t). Deterministic, any frame in any order.
import { clamp, lerp, hash, TAU, ss, eio, back } from '/core/lib.js';
import * as T from './toon.js';
import { drawChar, setEyes } from './rig.js';
import { lookFor, post } from './look.js';
import './objects.js';
import { drawSet, FLOOR, fabricator } from './sets.js';
import { drawProp } from './props.js';

const cv = document.getElementById('c');
const QS = new URLSearchParams(location.search);
cv.width = T.W; cv.height = T.H;
const g = T.init(cv);
g.wordSpacing = "5px";
const TL = await (await fetch('timeline.json')).json();
const LIPS = await (await fetch('lips.json')).json();
const LOOK = lookFor(QS.get('style') || TL.style); T.setInk(LOOK.ink); setEyes(LOOK.eyes, LOOK.gloves);
const CAST = Object.fromEntries(TL.cast.map(c => [c.id, c]));
const SETS = Object.fromEntries(TL.sets.map(s => [s.id, s]));
for (const sc of TL.scenes) sc.bl = TL.beats.filter(b => b.scene === sc.id);
const CS = 1.4;   // character scale in the world
const W = T.W, H = T.H, VERT = T.VERT, VZ = VERT ? 1920 / 1080 : 1, OX = (W - 1920) / 2, OY = (H - 1080) / 2, q12 = t => Math.floor(t * 12 + 1e-6) / 12;
const find = (arr, t) => { let lo = 0, hi = arr.length - 1, r = arr[0]; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m].t0 <= t) { r = arr[m]; lo = m + 1; } else hi = m - 1; } return r; };
const colOf = c => c.pal.top || c.pal.body || '#888';

// —— character state at time t ——
function charState(cid, sc, t, shot) {
  const c = CAST[cid], tq = q12(t);
  let emo = 'neutral', act = null, u = 0, prop = null, worn = null, present = sc.start_present[cid] !== false, walk = false, xoff = 0, asleep = false, dormant = false;
  const wake = sc.bl.find(b => b.who === cid && b.act === 'wake');
  if (wake && t < wake.t0) dormant = true;
  for (const b of sc.bl) {
    if (b.t0 > t) break;
    if (b.who !== cid) continue;
    if (b.emo) emo = b.emo;
    if (b.act === 'sleep') asleep = true;
    if (b.act === 'wake') asleep = false;
    if (b.act === 'wear' && t >= b.t1) worn = b.prop;
    if (b.act === 'enter_l' || b.act === 'enter_r') { present = true; if (t < b.t1) { const k = ss((t - b.t0) / (b.t1 - b.t0)); xoff = (1 - k) * (b.act === 'enter_l' ? -1300 : 1300); walk = true; } }
    if (b.act === 'exit_l' || b.act === 'exit_r') { const k = ss((t - b.t0) / (b.t1 - b.t0)); xoff = k * (b.act === 'exit_l' ? -1300 : 1300); walk = t < b.t1; if (t >= b.t1) present = false; }
    if (t < b.t1 && b.act && !['enter_l', 'enter_r', 'exit_l', 'exit_r', 'sleep', 'wake'].includes(b.act)) { act = b.act; u = (tq - b.t0) / (b.t1 - b.t0); prop = b.prop || null; }
    if (b.act === 'sleep' && t < b.t1 && b.type === 'action') act = 'sleep';
  }
  if (asleep) act = act || 'sleep';
  // talking
  let talk = 0; const L = find(TL.lines, t);
  if (L && L.who === cid && !L.off && t >= L.t0 && t < L.t1) { const arr = LIPS[L.lid] || []; talk = arr[Math.min(arr.length - 1, Math.max(0, Math.floor((tq - L.t0) * 24)))] || 0; }
  const x = sc.block[cid] + xoff;
  // facing: toward the other people in the scene
  const others = sc.cast.filter(o => o !== cid && CAST[o].kind !== 'creature');
  const avg = others.length ? others.reduce((s, o) => s + sc.block[o], 0) / others.length : 960;
  let face = avg >= sc.block[cid] ? 1 : -1;
  if (walk) face = xoff < 0 ? 1 : -1;
  if (act === 'turn') face = -face;
  // look at the speaker (or the camera in a close-up of yourself)
  let look = [0, 0];
  if (L && t < L.t1 + .6 && L.who !== cid && sc.block[L.who] != null) look = [Math.sign(sc.block[L.who] - x) * face * .8, 0];
  else if (shot && shot.type === 'cu') look = [.25, .1];
  if (emo === 'sad') look[1] = .5;
  const seed = hash(cid.length * 7.3 + c.h);
  const bt = (t + seed * 4) % 3.7, blink = !dormant && (bt < .1 || (emo === 'panic' && (t * 1.7 + seed) % 1.1 < .07));
  if (dormant) { act = 'sleep'; }
  return { x, present, st: { emo: dormant ? 'neutral' : emo, talk, act, u: clamp(u), t: tq, look, blink, face, walk, prop, worn, dormant } };
}

// —— camera ——
function camera(shot, sc, t) {
  const u = clamp((t - shot.t0) / Math.max(.01, shot.t1 - shot.t0));
  let cx = 960, cy = 540, z = 1;
  if (shot.type === 'two' && shot.on && shot.on.length) {
    const xs = shot.on.map(c => sc.block[c]); const a = Math.min(...xs), b = Math.max(...xs);
    const hmax = Math.max(...shot.on.map(c => CAST[c].h)) * CS;
    z = clamp(1920 / (b - a + 820), 1.05, 1.75); cx = (a + b) / 2; cy = FLOOR - hmax * .62;
  } else if (shot.type === 'cu' && shot.on && shot.on[0]) {
    const c = CAST[shot.on[0]]; const hx = sc.block[shot.on[0]], ch = c.h * CS;
    z = clamp(1080 / (ch * (c.kind === 'creature' ? 2.6 : 1.05)), 1.4, 3.2);
    const headY = FLOOR - ch * (c.kind === 'robot' ? .8 : c.kind === 'creature' ? .5 : .82);
    cx = hx + 40 * (z > 2 ? 1 : 0) * 0; cy = headY + (540 - 440) / z;
  } else if (shot.type === 'device') { cx = 1640; cy = FLOOR - 300; z = 1.7; }
  if (shot.t1 - shot.t0 > 1.4) z *= 1 + .035 * eio(u);           // slow push-in
  const cuOff = VERT && shot.type === 'cu' && shot.on && shot.on[0] && !charState(shot.on[0], sc, t, shot).present;   // Shorts: close-up on someone not on stage yet -> frame who is
  if (VERT && !cuOff && shot.type === 'cu' && shot.on && shot.on[0]) {          // Shorts: a close-up must still fit the character's full width (big props: cloud, donut, umbrella)
    const c = CAST[shot.on[0]], cw = (c.w || c.h * .6) * CS;
    z = Math.min(z, Math.max(.75, 1080 / (cw * 1.3 * VZ)));
    if (c.kind === 'object') cy = FLOOR - c.h * CS * .5 + .1 * 1920 / (z * VZ);   // whole prop-character centred at 40 % height, above the captions
  }
  if (VERT && (cuOff || (shot.type !== 'cu' && shot.type !== 'device'))) {          // Shorts: punch in so the cast fills ~half the frame, then follow the speaker
    const on = (shot.on && shot.on.length && !cuOff ? shot.on : sc.cast).filter(c => sc.block[c] != null);
    const hm = Math.max(200, ...on.map(c => CAST[c].h * CS));
    z = Math.max(z, clamp(.5 * 1080 / hm, 1, 2.2)); cy = FLOOR - hm * .42;
    cx = vfocus(sc, shot, t, z);
  }
  // keep the view inside the set
  const hw = W / 2 / (z * VZ), hh = H / 2 / (z * VZ);
  cx = clamp(cx, -640 + hw, 2560 - hw); cy = clamp(cy, -380 + hh, FLOOR + 380 - hh);
  return { cx, cy, z };
}

// —— Shorts (vert=1): camera follows the speaker; big word-by-word captions; hook title; end card ——
function vfocus(sc, shot, t, z) {
  const vis = 1080 / (z * VZ);                                   // world width inside the 9:16 frame
  const P = {}; for (const c of sc.cast) if (sc.block[c] != null) { const s = charState(c, sc, t, shot); if (s.present) P[c] = s.x; }   // only characters actually on stage now
  const on = (shot.on && shot.on.length ? shot.on : sc.cast).filter(c => P[c] != null);
  if (on.length) { const xs = on.map(c => P[c]), a = Math.min(...xs), b = Math.max(...xs); if (b - a < vis * .62) return (a + b) / 2; }
  const ls = TL.lines.filter(l => l.t0 >= sc.t0 && l.t0 < sc.t1 && !l.off && P[l.who] != null);   // a voice from someone not (yet) on stage never pulls the frame onto an empty set
  if (!ls.length) return on.length ? P[on[0]] : (Object.values(P)[0] ?? 960);
  let i = -1; for (let k = 0; k < ls.length; k++) if (ls[k].t0 - .3 <= t) i = k;
  if (i < 0) return P[ls[0].who];
  const cur = P[ls[i].who], prev = i > 0 ? P[ls[i - 1].who] : cur;
  return lerp(prev, cur, eio(clamp((t - (ls[i].t0 - .3)) / .5)));
}
function vsubs(t) {
  const L = find(TL.lines, t); if (!L || t < L.t0) return;
  const next = TL.lines[TL.lines.indexOf(L) + 1];
  let end = Math.max(L.t1 + .35, L.t0 + .9 + L.text.length / 17); if (next) end = Math.min(end, next.t0 - .02);
  if (t >= end) return;
  g.setTransform(1, 0, 0, 1, 0, 0);
  const font = '800 70px "Baloo 2"', rows = wrap(L.text, 920, font), lh = 80, y0 = H * .70 - (rows.length - 1) * lh / 2;
  const nW = L.text.split(' ').length, cur = Math.min(nW - 1, Math.floor(clamp((t - L.t0) / Math.max(.3, L.t1 - L.t0)) * nW));
  let wi = 0; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  rows.forEach((r, k) => {
    g.font = font; const ws = r.split(' '); let x = W / 2 - g.measureText(r).width / 2; const y = y0 + k * lh;
    ws.forEach((w, j) => { g.lineWidth = 16; g.strokeStyle = '#1b1422'; g.strokeText(w, x, y); g.fillStyle = (wi === cur && t < L.t1) ? '#ffd23f' : '#ffffff'; g.fillText(w, x, y); x += g.measureText(j < ws.length - 1 ? w + ' ' : w).width; wi++; });
  });
  const name = (L.off ? L.name + ' · off screen' : L.name).toUpperCase(); g.font = '800 34px "Baloo 2"';
  const wN = g.measureText(name).width + 44, px = W / 2 - wN / 2, py = y0 - lh / 2 - 66;
  T.reset(); T.shape(T.rr(px, py, wN, 54, 26), { fill: colOf(CAST[L.who]), lw: 5, boil: .6 });
  g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'center'; g.lineWidth = 7; g.strokeStyle = '#1b1422'; g.strokeText(name, W / 2, py + 29); g.fillStyle = '#fff'; g.fillText(name, W / 2, py + 29);
}
function bigText(lines, y0, s, alpha) {
  g.globalAlpha = alpha; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  let y = y0;
  lines.forEach((ln, i) => {
    let px = 104; g.font = `${px}px "Titan One"`; while (g.measureText(ln).width > 960 && px > 56) { px -= 4; g.font = `${px}px "Titan One"`; }
    g.setTransform(s, 0, 0, s, W / 2, y); g.lineWidth = 24; g.strokeStyle = '#1b1422'; g.strokeText(ln, 0, 0); g.fillStyle = i % 2 ? '#ffcf4a' : '#ffffff'; g.fillText(ln, 0, 0);
    y += px + 24;
  });
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
}
function vhook(lt) {
  const txt = QS.get('hook'); if (!txt || lt > 3.4) return;
  const a = clamp(lt / .3); bigText(txt.split('|'), 250, a < 1 ? back(a, 2.2) : 1, lt > 3.0 ? clamp((3.4 - lt) / .4) : 1);
}
function vcta(lt) {
  const txt = QS.get('cta'); const d = window.DUR - lt; if (!txt || d > 3.2) return;
  const a = clamp((3.2 - d) / .3); bigText(txt.split('|'), 250, a < 1 ? back(a, 2.2) : 1, 1);
}

// —— overlays ——
function wrap(str, maxW, font) { g.font = font; const words = str.split(' '), out = []; let cur = ''; for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (g.measureText(tst).width > maxW && cur) { out.push(cur); cur = w; } else cur = tst; } if (cur) out.push(cur); return out; }
function subtitles(t) {
  const i = TL.lines.findIndex(l => l.t0 > t) - 1, idx = i < -1 ? TL.lines.length - 1 : (i === -2 ? TL.lines.length - 1 : i);
  const L = TL.lines[idx < 0 ? TL.lines.length - 1 : idx]; if (!L || t < L.t0) return;
  const next = TL.lines[TL.lines.indexOf(L) + 1];
  const sc = TL.scenes.find(s => L.t0 >= s.t0 && L.t0 < s.t1);
  let end = Math.max(L.t1 + .35, L.t0 + .9 + L.text.length / 17);
  if (next) end = Math.min(end, next.t0 - .02); if (sc) end = Math.min(end, sc.t1 - .05);
  if (t >= end) return;
  g.setTransform(1, 0, 0, 1, 0, 0);
  const font = '800 50px "Baloo 2"', rows = wrap(L.text, 1300, font), y0 = H - 64 - (rows.length - 1) * 58;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  rows.forEach((r, k) => { g.font = font; g.lineWidth = 11; g.strokeStyle = '#1b1422'; g.strokeText(r, W / 2, y0 + k * 58); g.fillStyle = '#ffffff'; g.fillText(r, W / 2, y0 + k * 58); });
  // speaker pill
  const name = (L.off ? L.name + ' · earpiece' : L.name).toUpperCase(); g.font = '800 28px "Baloo 2"';
  const wN = g.measureText(name).width + 36, w0 = Math.min(1300, Math.max(...rows.map(r => { g.font = font; return g.measureText(r).width; })));
  const px = W / 2 - w0 / 2 - wN - 18, py = y0 - 22;
  T.reset(); T.shape(T.rr(px, py, wN, 46, 22), { fill: colOf(CAST[L.who]), lw: 5, boil: .6 });
  g.setTransform(1, 0, 0, 1, 0, 0); g.font = '800 28px "Baloo 2"'; g.lineWidth = 6; g.strokeStyle = '#1b1422'; g.strokeText(name, px + wN / 2, py + 25); g.fillStyle = '#fff'; g.fillText(name, px + wN / 2, py + 25);
}
function tagOverlay(t) {
  const tg = TL.tags.find(x => t >= x.t0 && t < x.t1); if (!tg) return;
  const n = Math.floor((t - tg.t0) * 34), s = tg.text.slice(0, n) + ((Math.floor(t * 3) % 2 && n < tg.text.length + 8) ? '_' : '');
  g.setTransform(1, 0, 0, 1, 0, 0); g.font = '40px "VT323"'; const w = Math.max(200, g.measureText(tg.text).width + 60);
  T.reset(); T.shape(T.rr(56, 48, w, 64, 10), { fill: '#141024', lw: 5, alpha: .92 });
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#e8f4ff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(s, 84, 82);
}
function titleCard(shot, t, kind) {
  const u = t - shot.t0, P = ['#1b1422', '#ff4f9a', '#ffcf4a', '#7fd1c2'];
  T.reset(); T.screenRect(P[0]);
  T.push(); T.translate(W / 2, H / 2); T.rotate(q12(t) * .3);
  for (let i = 0; i < 12; i++) T.fillOnly([[0, 0], [Math.cos(i * TAU / 12) * 2000, Math.sin(i * TAU / 12) * 2000], [Math.cos((i + .5) * TAU / 12) * 2000, Math.sin((i + .5) * TAU / 12) * 2000]], i % 2 ? '#2a1f3a' : '#221a30', { boil: .3 });
  T.pop();
  const txt = shot.text || TL.title, words = txt.split(' '), lines = []; let cur = '';
  g.font = '110px "Titan One"'; for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (g.measureText(tst).width > (VERT ? 900 : 1500) && cur) { lines.push(cur); cur = w; } else cur = tst; } lines.push(cur);
  let k = 0; const per = .07, y0 = H / 2 - (lines.length - 1) * 66 - (kind === 'end' ? 60 : 0);
  lines.forEach((ln, li) => {
    g.font = '110px "Titan One"'; let x = W / 2 - g.measureText(ln).width / 2;
    for (const ch of ln) {
      const w = g.measureText(ch).width, a = q12(u) - k * per; k++;
      if (a > 0) { const s = a < .25 ? back(a / .25, 2.2) : 1; g.setTransform(s, 0, 0, s, x + w / 2, y0 + li * 132 + Math.sin(t * 3 + k) * 3); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.lineJoin = 'round'; g.strokeStyle = '#1b1422'; g.strokeText(ch, 0, 0); g.fillStyle = P[1 + (k % 3)]; g.fillText(ch, 0, 0); }
      x += w;
    }
  });
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (kind === 'end') {
    g.font = '800 44px "Baloo 2"'; g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.fillText(TL.title, 960, 700);
    g.font = '400 28px "Baloo 2"'; g.fillStyle = '#c9c2dd';
    ['Original animation and story · Toon Universe Stories', 'Voices: Kokoro TTS (Apache-2.0) · Music: original, made with ACE-Step 1.5 (MIT) · Sound effects synthesized in code', 'Animation engine adapted from Lemo-Opuscar by Lemomo (LemoLab), MIT'].forEach((s, i) => g.fillText(s, 960, 800 + i * 40));
  }
}
function insertShot(shot, sc, t) {
  const S = SETS[sc.set], p = S.pal, u = t - shot.t0;
  T.reset(); T.screenRect(p[2]);
  T.push(); T.translate(960 + OX, 540 + OY); T.rotate(q12(t) * .1);
  for (let i = 0; i < 10; i++) T.fillOnly([[0, 0], [Math.cos(i * TAU / 10) * 1800, Math.sin(i * TAU / 10) * 1800], [Math.cos((i + .5) * TAU / 10) * 1800, Math.sin((i + .5) * TAU / 10) * 1800]], p[0], { boil: .3, alpha: .35 });
  T.pop();
  const z = 2.6 * (1 + .04 * eio(clamp(u / 2.5)));
  T.push(); T.translate(960 + OX, 640 + OY); T.scale((VERT ? 1.25 : 1) * (u < .25 ? z * back(u / .25, 1.6) : z)); drawProp(shot.prop || 'box', 0, 60, q12(t), { label: '' }); T.pop();
  if (shot.label) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.font = '800 46px "Baloo 2"'; const w = g.measureText(shot.label).width + 70;
    const ly = VERT ? 420 : 150;
    T.reset(); T.shape(T.rr(W / 2 - w / 2, ly, w, 84, 16), { fill: '#ffffff', lw: 7 });
    g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1b1422'; g.fillText(shot.label, W / 2, ly + 44);
  }
}

function deviceState(sc, t) {
  let st = { on: 0, out: null, pop: 1 };
  for (const b of sc.bl) {
    if (b.type !== 'device' || b.t0 > t) continue;
    const u = (t - b.t0) / (b.t1 - b.t0);
    if (u < 1) { st.on = Math.min(1, u * 3, (1 - u) * 4 + .2); st.out = u > .7 ? b.out : st.out; st.pop = (u - .7) / .3; }
    else { st.on = 0; st.out = b.out; st.pop = 1; }
  }
  return st;
}

function scene(sc, shot, t) {
  const S = SETS[sc.set], cam = camera(shot, sc, t);
  let shx = 0, shy = 0;
  const L = find(TL.lines, t);
  if (shot.type === 'cu' && L && L.emo === 'panic' && t >= L.t0 && t < L.t0 + .45) { shx = (hash(Math.floor(t * 24)) - .5) * 16; shy = (hash(Math.floor(t * 24) + 9) - .5) * 12; }
  T.reset(); T.screenRect(S.pal[0]);
  T.translate(W / 2 + shx, H / 2 + shy); T.scale(cam.z * VZ); T.translate(-cam.cx, -cam.cy);
  T.S.lwScale = LOOK.lws;
  const stSet = { device: deviceState(sc, t) };
  const horn = sc.bl.find(b => b.sfx === 'horn'); if (horn && t >= horn.t0) stSet.bus = (t - horn.t0) / 1.6;
  drawSet(S, q12(t), stSet);
  const states = sc.cast.map(cid => ({ cid, ...charState(cid, sc, t, shot) })).filter(s => s.present).sort((a, b) => a.x - b.x);
  for (const s of states) { T.push(); T.translate(s.x, FLOOR); T.scale(CS); drawChar(CAST[s.cid], s.st); T.pop(); }
}

const FROM = +(QS.get('from') || 0), LEN = +(QS.get('len') || 0);
window.DUR = LEN > 0 ? Math.min(LEN, TL.dur - FROM) : TL.dur;
window.render = (t) => {
  const lt = t; t += FROM;
  t = clamp(t, 0, TL.dur - 1e-3);
  T.frame(t, { amp: LOOK.amp }); T.S.lwScale = LOOK.lws;
  const shot = find(TL.shots, t), sc = TL.scenes.find(s => t >= s.t0 && t < s.t1) || TL.scenes[TL.scenes.length - 1];
  if (shot.type === 'title' || shot.type === 'end') titleCard(shot, t, shot.type);
  else if (shot.type === 'insert') insertShot(shot, sc, t);
  else scene(sc, shot, t);
  post(g, LOOK, t, t - shot.t0 < 1 / 24);
  T.S.lwScale = 1;
  if (VERT) { if (shot.type !== 'title' && shot.type !== 'end') vsubs(t); vhook(lt); vcta(lt); }
  else if (shot.type !== 'title' && shot.type !== 'end' && !QS.get('thumb')) { tagOverlay(t); subtitles(t); }
  if (QS.get('thumb')) thumbOverlay();
};
function thumbOverlay() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  const lines = (QS.get('thumb') || TL.title).split('|');
  lines.forEach((ln, i) => { g.font = '118px "Titan One"'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = '#1b1422'; g.strokeText(ln, 70, 150 + i * 135); g.fillStyle = i % 2 ? '#ffcf4a' : '#ffffff'; g.fillText(ln, 70, 150 + i * 135); });
}
await Promise.all(['800 50px "Baloo 2"', '110px "Titan One"', '40px "VT323"'].map(f => document.fonts.load(f)));
window.READY = true;
