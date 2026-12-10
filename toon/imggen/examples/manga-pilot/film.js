// "2:17" — pilot test in the Manga Panels style (Lemo-Opuscar). Original characters; not for release.
// Every drawing comes from the free CPU image generator (stable-diffusion.cpp + FLUX.2 [klein] 4B), screened by tools/prep.py.
// Picture: Canvas 2D through kit.js (copied from the style's demo). Grid: 150 BPM, 1 beat = 0.4 s.
import {
  W, H, PAPER, INK, ACC, X, clamp, lerp, seg, eo, eio, back, rng, boil, IMG, load, halo, tone, lineTone, makeGrain, grain,
  TX, reg, path, panel, frame, put, cover, coverPt, focus, speed, rings, star, sfx, HITS, cam, flash
} from './kit.js';

const B = 0.4, DUR = 46.4;
const FLIP = 3.2 + 2.4;   // the minute hand jumps to 2:17 (an impact frame), leaving the caption its reading time
const S = { s1: 0, s2: 3.2, s3: 8.0, s4: 14.0, s5: 19.2, s6: 26.4, s7: 33.0, s8: 41.0 };
// points measured on the generated drawings (relative u, v of the source image); see tools/points.md
const P = {
  lamp: [.5, .28], tunnel: [.5, .62], headlight: [.5, .45], ticket: [.55, .5], edge: [.5, .78], backFeet: [.5, 1.0],
};

// ── Horizontal narration box for a film in English (STYLE.md §4): paper box, 5 px ink border, offset ink shadow ──
function nbox(t, id, lines, t0, t1, x, y, size = 46, o = {}) {
  if (t < t0 - .03 || t > t1) return;
  X.save(); X.font = `900 ${size}px SerifL`;
  const pad = size * .5, lh = size * 1.22;
  const w = Math.max(...lines.map(l => X.measureText(l).width)) + pad * 2, h = lines.length * lh + pad * 2 - size * .22;
  const k = back(seg(t, t0 - .03, t0 + .12), 1.6);
  X.translate(x + w / 2, y + h / 2); X.rotate(o.rot || 0); X.scale(lerp(.7, 1, k), lerp(.7, 1, k)); X.translate(-w / 2, -h / 2);
  X.fillStyle = INK; X.fillRect(9, 9, w, h); X.fillStyle = PAPER; X.fillRect(0, 0, w, h);
  X.lineWidth = 5; X.strokeStyle = INK; X.strokeRect(0, 0, w, h);
  X.fillStyle = INK; X.textBaseline = 'alphabetic'; X.textAlign = 'left';
  const words = lines.join(' ').split(' ').length, rev = Math.min(.7, (t1 - t0) * .3);
  let n = 0;
  lines.forEach((l, i) => {
    let xx = pad;
    for (const wd of l.split(' ')) {
      const ti = t0 + n / words * rev; n++;
      const ww = X.measureText(wd + ' ').width;
      if (t >= ti) { X.globalAlpha = eo(seg(t, ti, ti + .08)); X.fillText(wd, xx, pad + size * .82 + i * lh); }
      xx += ww;
    }
  });
  X.globalAlpha = 1; reg(id, lines.join(' '), 0, 0, w, h); X.restore();
}

// ── code-drawn station clock (no numerals: lettering is code, and a clock face reads without them) ──
function clock(cx, cy, R, minute, t) {
  X.save(); X.translate(cx, cy);
  X.fillStyle = PAPER; X.beginPath(); X.arc(0, 0, R, 0, Math.PI * 2); X.fill();
  X.lineWidth = R * .07; X.strokeStyle = INK; X.stroke();
  X.lineWidth = R * .018; X.beginPath(); X.arc(0, 0, R * .9, 0, Math.PI * 2); X.stroke();
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * Math.PI * 2, big = i % 5 === 0;
    X.save(); X.rotate(a); X.fillStyle = INK;
    X.fillRect(-(big ? R * .028 : R * .009), -R * .86, big ? R * .056 : R * .018, big ? R * .14 : R * .06); X.restore();
  }
  const hand = (ang, len, wid, col = INK) => { X.save(); X.rotate(ang); X.fillStyle = col;
    X.beginPath(); X.moveTo(-wid, R * .12); X.lineTo(-wid * .6, -len); X.lineTo(0, -len - wid * 1.6); X.lineTo(wid * .6, -len); X.lineTo(wid, R * .12); X.closePath(); X.fill(); X.restore(); };
  hand((2 + minute / 60) / 12 * Math.PI * 2, R * .48, R * .045);
  hand(minute / 60 * Math.PI * 2, R * .74, R * .03);
  X.fillStyle = INK; X.beginPath(); X.arc(0, 0, R * .06, 0, Math.PI * 2); X.fill();
  X.restore();
}

function page() { X.setTransform(1, 0, 0, 1, 0, 0); X.fillStyle = PAPER; X.fillRect(0, 0, W, H); }

// ── sections ──
function S1(t) {   // a single sound effect on an empty page: the clock's tick, twice, then a held breath
  sfx(t, 'タク', 1180, 470, 150, .8, { seed: 11, rot: -.08, sp: 1.0 });
  sfx(t, 'タク', 620, 640, 110, 2.0, { seed: 12, rot: .1, sp: 1.0 });
}

function S2(t) {   // the clock: 2:16 → 2:17 on the beat, impact
  const u = t - S.s2, flip = FLIP;
  const m = t < flip ? 16 : 16 + back(seg(t, flip, flip + .16), 2.4);
  cam(t, W / 2, H / 2, lerp(1.0, 1.08, eio(seg(t, S.s2, S.s3))), 0, () => {
    panel(t, [[150, 70], [1770, 40], [1800, 1010], [120, 1040]], S.s2, 'L', (x0, y0, w, h) => {
      X.drawImage(tone('clockbg', w, h, (a, b) => .1 + .5 * Math.hypot(a - .5, b - .5) * 1.6, 8), x0, y0);
      if (t >= flip) focus(960, 540, 470, 470, 160, 31 + boil(t), INK, 7, 1400);
      clock(960, 540, 400, m, t);
    });
  });
  if (t >= flip) nbox(t, 'n_time', ['2:17 AM.'], flip + .05, S.s3, 1380, 830, 62);
}

function S3(t) {   // the platform inks in, panel by panel; a slow push
  const z = lerp(1.0, 1.05, eio(seg(t, S.s3, S.s4)));
  cam(t, W / 2, H / 2, z, 0, () => {
    panel(t, [[60, 50], [1860, 50], [1860, 560], [60, 610]], S.s3, 'L', (x0, y0, w, h) =>
      cover('station', x0, y0, w, h, { z: lerp(1.0, 1.08, seg(t, S.s3, S.s4)), fv: .45 }));
    panel(t, [[1000, 650], [1860, 610], [1860, 1030], [1000, 1030]], S.s3 + 2 * B, 'L', (x0, y0, w, h) => {
      cover('station', x0, y0, w, h, { z: 2.6, fu: P.lamp[0], fv: P.lamp[1] });
      const [lx, ly] = coverPt('station', x0, y0, w, h, { z: 2.6, fu: P.lamp[0], fv: P.lamp[1] }, P.lamp[0], P.lamp[1]);
      if (boil(t, 8) % 5 !== 0) star(lx, ly + 20, 46, .3);
    });
    panel(t, [[60, 690], [940, 655], [940, 1030], [60, 1030]], S.s3 + 4 * B, 'L', (x0, y0, w, h) =>
      cover('station', x0, y0, w, h, { z: 1.9, fu: P.tunnel[0], fv: P.tunnel[1] }));
  });
  nbox(t, 'n_station', ['A station that is only', 'there for one minute.'], S.s3 + 4.5 * B, S.s4 - .05, 1230, 80, 44);
}

function S4(t) {   // she breaks the frame, running in from the right (reading direction)
  const u = seg(t, S.s4, S.s4 + .3);
  cam(t, W / 2, H / 2, lerp(1.04, 1.0, eo(seg(t, S.s4, S.s5))), -.02, () => {
    const pts = [[90, 70], [1830, 120], [1790, 1010], [130, 970]];
    panel(t, pts, S.s4, 'L', (x0, y0, w, h) => {
      X.drawImage(lineTone('runbg', w, h, (a, b) => .25 + .35 * b, 9, -8), x0, y0);
      speed(x0, y0, w, h, -.08, 70, 41, t - S.s4, 2600, INK, 5);
    }, { slam: 90 });
    put('runH', .5, .5, lerp(1500, 900, eo(u)), 600, 1040, -.04 + .01 * Math.sin(t * 9));
  });
  sfx(t, 'ダッ', 1480, 230, 230, S.s4 + .1, { seed: 21, rot: -.15 });
}

function S5(t) {   // anticipation triptych: ready → eye → the red ticket; then a push into the ticket
  const push = eio(seg(t, S.s5 + 8 * B, S.s6));
  const hp = [[60, 580], [1240, 545], [1240, 1025], [60, 1025]];
  const tk = coverPt('hand', 60, 545, 1180, 480, { z: lerp(1, 1.15, push), fu: P.ticket[0], fv: P.ticket[1] }, P.ticket[0], P.ticket[1]);
  cam(t, lerp(W / 2, tk[0], push), lerp(H / 2, tk[1], push), lerp(1, 1.9, push), 0, () => {
    panel(t, [[1290, 55], [1865, 55], [1865, 1025], [1290, 1025]], S.s5, 'L', (x0, y0, w, h) => {
      X.drawImage(tone('readybg', w, h, (a, b) => .45 * (1 - Math.hypot(a - .5, b - .4) * 1.5), 7), x0, y0);
      put('ready', .5, 0, x0 + w / 2, y0 + 70, h * .98);
    });
    panel(t, [[60, 55], [1240, 55], [1240, 500], [60, 535]], S.s5 + 2 * B, 'L', (x0, y0, w, h) => {
      cover('eye', x0, y0, w, h, { z: lerp(1, 1.06, seg(t, S.s5 + 2 * B, S.s6)) });
    });
    panel(t, hp, S.s5 + 4 * B, 'L', (x0, y0, w, h) => {
      cover('hand', x0, y0, w, h, { z: lerp(1, 1.15, push), fu: P.ticket[0], fv: P.ticket[1] });
      if (t > S.s5 + 4 * B) rings(tk[0], tk[1], 130, 4, 34, 51 + boil(t), INK, 4);
    });
  });
  nbox(t, 'n_ticket', ['Her ticket was punched', 'ten years ago.'], S.s5 + 8.5 * B, S.s6 - .05, 120, 760, 46);
}

function S6(t) {   // the train comes out of the dark: light drawn by removing tone, a white-out
  const u = seg(t, S.s6, S.s7), z = lerp(1.0, 1.35, eio(u));
  const hp = coverPt('train', 0, 0, W, H, { fu: P.headlight[0], fv: P.headlight[1] }, P.headlight[0], P.headlight[1]);
  cam(t, lerp(W / 2, hp[0], eio(u)), lerp(H / 2, hp[1], eio(u)), z, 0, () => {
    panel(t, [[30, 30], [1890, 30], [1890, 1050], [30, 1050]], S.s6, 'U', (x0, y0, w, h) => {
      cover('train', x0, y0, w, h, { fu: P.headlight[0], fv: P.headlight[1] });
      const r = rng(61 + boil(t, 10)), n = 22, open = eo(seg(t, S.s6 + 1.2, S.s7 - .4));
      X.fillStyle = PAPER;
      for (let i = 0; i < n; i++) {   // white-out wedges grow from the headlight
        const a = i / n * Math.PI * 2 + r() * .1, half = (.04 + .05 * r()) * (.3 + open), L = 2400;
        X.beginPath(); X.moveTo(hp[0], hp[1]); X.lineTo(hp[0] + Math.cos(a - half) * L, hp[1] + Math.sin(a - half) * L);
        X.lineTo(hp[0] + Math.cos(a + half) * L, hp[1] + Math.sin(a + half) * L); X.closePath(); X.fill();
      }
      X.beginPath(); X.arc(hp[0], hp[1], 40 + 900 * Math.pow(seg(t, S.s7 - 1.6, S.s7 - .1), 2), 0, Math.PI * 2); X.fill();
    });
  });
  sfx(t, 'ドドド', 260, 860, 200, S.s6 + 2 * B, { seed: 71, rot: -.08, stag: .08, sp: 1.0 });
}

function S7(t) {   // the quiet panel (間): she is alone on the platform, the train is gone; no lettering, no effect lines
  const z = lerp(1.0, 1.05, eio(seg(t, S.s7, S.s8)));
  cam(t, W / 2, H / 2, z, 0, () => {
    panel(t, [[160, 170], [1760, 170], [1760, 910], [160, 910]], S.s7, 'L', (x0, y0, w, h) => {
      cover('station', x0, y0, w, h, { z: 1.05, fv: .5 });
      const [ex, ey] = coverPt('station', x0, y0, w, h, { z: 1.05, fv: .5 }, P.edge[0], P.edge[1]);
      put('back', P.backFeet[0], P.backFeet[1], ex, ey, 430);
      if (t > S.s7 + 4.0 && t < S.s7 + 4.8 && IMG.back) {   // one glint on the red ticket (P.backTicket: u, v on the back view)
        const hh = 430, ww = hh * IMG.back.width / IMG.back.height, k = Math.sin(seg(t, S.s7 + 4.0, S.s7 + 4.8) * Math.PI);
        star(ex + (P.backTicket[0] - P.backFeet[0]) * ww, ey + (P.backTicket[1] - P.backFeet[1]) * hh, 34 * k, .4);
      }
    }, { slam: 0 });
  });
}

function S8(t) {   // end card: "to be continued" in a box, the ticket, a small colophon
  nbox(t, 'n_tbc', ['TO BE CONTINUED'], S.s8 + .1, DUR, 150, 330, 84);
  panel(t, [[1240, 170], [1680, 150], [1700, 640], [1260, 660]], S.s8 + .6, 'L', (x0, y0, w, h) => cover('ticket', x0, y0, w, h, { z: lerp(1, 1.06, seg(t, S.s8 + .6, DUR)) }));
  if (t >= S.s8 + 1.0) {
    X.save(); X.font = '600 28px Barlow'; X.fillStyle = INK; X.textAlign = 'left';
    const L = ['2:17 · PILOT TEST, NOT FOR RELEASE · Manga Panels style (Lemo-Opuscar, MIT)',
      'Drawings generated with stable-diffusion.cpp + FLUX.2 [klein] 4B (Apache-2.0) on CPU · screentone printed in code',
      'Music and sound synthesized in code · Original story and characters'];
    X.lineWidth = 3; X.strokeStyle = INK; X.beginPath(); X.moveTo(300, 812); X.lineTo(1620, 812); X.stroke();
    L.forEach((l, i) => X.fillText(l, 300, 860 + i * 42));
    X.restore();
    TX.push({ id: 'colophon', text: L.join(' '), x0: 300, y0: 830, x1: 1620, y1: 950, pass: true });
  }
}

function render(t) {
  TX.length = 0; page();
  if (t < S.s2) S1(t);
  else if (t < S.s3) S2(t);
  else if (t < S.s4) S3(t);
  else if (t < S.s5) S4(t);
  else if (t < S.s6) S5(t);
  else if (t < S.s7) S6(t);
  else if (t < S.s8) S7(t);
  else S8(t);
  X.setTransform(1, 0, 0, 1, 0, 0);
  // impact frames on the section cuts (2 frames)
  for (const [at, inv] of [[FLIP, false], [S.s4, false], [S.s6, true], [S.s7 - 2 / 30, true]]) if (flash(t, at, inv)) break;
  grain();
}

function buildEvents() {
  const EV = [], ev = (t, type, v = 1, pan = 0) => EV.push({ t: +t.toFixed(3), type, v, pan });
  const hit = (t, a) => HITS.push([t, a]);
  ev(.8, 'tick', 1, .2); ev(2.0, 'tick', .8, -.2);
  ev(S.s2 - .08, 'brush', .6); for (let i = 0; i < 8; i++) ev(S.s2 + i * B, 'tick', .35, i % 2 ? .2 : -.2);
  ev(FLIP, 'bong', 1); ev(FLIP, 'impact', .8); hit(FLIP, 26);
  for (const k of [0, 2, 4]) { ev(S.s3 + k * B - .08, 'brush', .6, -.3 + k * .15); hit(S.s3 + k * B, 8); }
  ev(S.s3 + 2 * B, 'buzz', .3, .4);
  ev(S.s4, 'impact', .9); ev(S.s4, 'whoosh', .8, .5); hit(S.s4, 30);
  for (let i = 0; i < 12; i++) ev(S.s4 + .2 + i * B / 1.0, 'step', .7, .3 - i * .05);
  for (const k of [0, 2, 4]) { ev(S.s5 + k * B - .08, 'brush', .7); ev(S.s5 + k * B, 'impact', .35); hit(S.s5 + k * B, 12); }
  ev(S.s5 + 6 * B, 'heart', .9); ev(S.s5 + 8 * B, 'heart', .9); ev(S.s5 + 10 * B, 'heart', 1); ev(S.s5 + 12 * B, 'heart', 1);
  ev(S.s6, 'impact', 1); hit(S.s6, 34); ev(S.s6, 'train', 1); ev(S.s6 + 2 * B, 'horn', .8);
  ev(S.s7 - .05, 'impact', 1); hit(S.s7 - .05, 20);
  ev(S.s7 + 4.0, 'glint', .5);
  ev(S.s8 + .1, 'brush', .6); ev(S.s8 + .1, 'impact', .4); ev(S.s8 + .6, 'page', .5);
  EV.sort((a, b) => a.t - b.t);
  return EV;
}

(async () => {
  window.DUR = DUR;
  const NAMES = ['station', 'run', 'ready', 'eye', 'hand', 'train', 'back', 'ticket'];
  await Promise.all(NAMES.map(load));
  for (const f of ['40px Dela', '900 40px SerifL', '800 40px Barlow', '600 40px Barlow']) await document.fonts.load(f);
  await document.fonts.ready;
  if (IMG.run) IMG.runH = halo(IMG.run, 12);
  try { Object.assign(P, await (await fetch('points.json')).json()); } catch (e) { }
  makeGrain();
  window.EV = buildEvents();
  window.TEXTS = () => TX.slice();
  window.render = render;
  window.READY = true;
})();
