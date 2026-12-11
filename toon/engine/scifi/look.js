// look.js — per-style look for the shared Toon Universe engine (original code).
// One engine draws every producible style; a LOOK sets ink, line weight, boil, eye design and a post pass:
//   scifi-toon       clean pastel sitcom toon (no post)
//   rubber-hose      1930s print: monochrome, gate weave, flicker, scratches, dust, vignette
//   midcentury-toon  1950s flat graphic: thin warm ink, paper fibre, slight colour misregistration, vignette
//   cel-anime-80s    80s cel on VHS: thin dark-navy ink, soft bloom, scanlines, grain, vignette
import { hash } from '/core/lib.js';
import { W, H } from './toon.js';

export const LOOKS = {
  'scifi-toon':      { ink: '#1b1422', lws: 1.0, amp: 1.7, eyes: 'toon', post: null },
  'rubber-hose':     { ink: '#0e0d0c', lws: 1.0, amp: 1.3, eyes: 'pie', post: 'oldfilm', gloves: true },
  'midcentury-toon': { ink: '#2b2320', lws: .62, amp: .7, eyes: 'dot', post: 'paper' },
  'cel-anime-80s':   { ink: '#1a1633', lws: .6, amp: .35, eyes: 'anime', post: 'vhs' },
};
export const lookFor = style => LOOKS[style] || LOOKS['scifi-toon'];

let buf = null, bg = null, small = null, sg = null, tex = {};
function off(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function ensure() { if (!buf) { buf = off(W, H); bg = buf.getContext('2d'); small = off(W / 4, H / 4); sg = small.getContext('2d'); } }

function noiseTex(key, n, alpha, seed) {   // pre-made grain/fibre layers (built once, cycled per frame)
  if (tex[key]) return tex[key];
  const out = [];
  for (let k = 0; k < n; k++) {
    const c = off(960, 540), x = c.getContext('2d'), im = x.createImageData(960, 540), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const v = hash(i * .37 + k * 101.3 + seed) * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = alpha; }
    x.putImageData(im, 0, 0); out.push(c);
  }
  return (tex[key] = out);
}
function paperTex() {
  if (tex.paper) return tex.paper;
  const c = off(W, H), x = c.getContext('2d'); x.fillStyle = '#f3e6c8'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) {   // fibres
    const px = hash(i * 1.7) * W, py = hash(i * 2.9 + 4) * H, a = hash(i * 5.1) * Math.PI, l = 6 + hash(i * 7.3) * 26;
    x.strokeStyle = `rgba(120,90,50,${.05 + hash(i * 3.3) * .08})`; x.lineWidth = .8; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(90,60,30,${hash(i * 9.1) * .12})`; x.fillRect(hash(i * 4.4) * W, hash(i * 6.6) * H, 2, 2); }
  return (tex.paper = c);
}
function scanTex() {
  if (tex.scan) return tex.scan;
  const c = off(W, H), x = c.getContext('2d'); x.fillStyle = 'rgba(0,0,0,.10)'; for (let y = 0; y < H; y += 4) x.fillRect(0, y, W, 2);
  return (tex.scan = c);
}
function vignette(g, s = .55) {
  const r = g.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .95);
  r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, `rgba(0,0,0,${s})`); g.fillStyle = r; g.fillRect(0, 0, W, H);
}

// Apply the post pass to the finished picture on canvas context g (before captions/tags, which stay clean).
export function post(g, look, t, cut = false) {
  if (!look.post) return;
  ensure(); g.setTransform(1, 0, 0, 1, 0, 0);
  const f = Math.floor(t * 24 + 1e-6);
  bg.setTransform(1, 0, 0, 1, 0, 0); bg.clearRect(0, 0, W, H); bg.drawImage(g.canvas, 0, 0);
  if (look.post === 'oldfilm') {
    const wx = Math.sin(t * 1.7) * 1.2 + (hash(f * .71) - .5) * 1.4, wy = Math.sin(t * 2.3 + 1) * 1.4 + (cut ? 5 : 0) + (hash(f * 1.31) - .5) * 1.2;
    const fl = 1 + (hash(f * 3.7) - .5) * .08;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.filter = `grayscale(1) sepia(.16) contrast(1.22) brightness(${fl.toFixed(3)})`;
    g.drawImage(buf, wx - 4, wy - 4, W + 8, H + 8); g.filter = 'none';
    const gr = noiseTex('film', 4, 34, 7)[f % 4]; g.globalCompositeOperation = 'overlay'; g.drawImage(gr, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
    const ns = Math.floor(hash(Math.floor(f / 3) * 2.2) * 3);   // scratches drift over a few frames
    for (let k = 0; k < ns; k++) { const x = hash(Math.floor(f / 3) * 5.5 + k) * W; g.strokeStyle = `rgba(240,240,230,${.18 + hash(f + k) * .2})`; g.lineWidth = 1.2 + hash(k + f * .3); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (hash(k * 9 + f) - .5) * 14, H); g.stroke(); }
    for (let k = 0; k < 14; k++) { if (hash(f * 7.7 + k) > .45) continue; const x = hash(f * 2.1 + k * 3.3) * W, y = hash(f * 4.3 + k * 1.9) * H, r = 1 + hash(f + k * 8) * 3.5; g.fillStyle = hash(k + f) > .5 ? 'rgba(10,10,10,.75)' : 'rgba(250,250,240,.6)'; g.beginPath(); g.ellipse(x, y, r, r * (.5 + hash(k * f) * .8), hash(k) * 3, 0, 6.3); g.fill(); }
    if (hash(f * .113) > .985) { const x = hash(f) * W; g.strokeStyle = 'rgba(15,15,15,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, hash(f * 3) * H); g.bezierCurveTo(x + 40, 200, x - 30, 300, x + 20, 420); g.stroke(); }   // hair
    vignette(g, .62);
  } else if (look.post === 'paper') {
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = .55; g.drawImage(paperTex(), 0, 0); g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = .07; g.drawImage(buf, 3, 2); g.globalAlpha = 1;   // slight print misregistration ghost
    const gr = noiseTex('papergrain', 3, 18, 3)[Math.floor(t * 12) % 3]; g.globalCompositeOperation = 'overlay'; g.drawImage(gr, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
    vignette(g, .28);
  } else if (look.post === 'vhs') {
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.filter = 'blur(6px) brightness(1.15)'; sg.drawImage(buf, 0, 0, 480, 270); sg.filter = 'none';
    g.globalCompositeOperation = 'screen'; g.globalAlpha = .32; g.drawImage(small, 0, 0, W, H); g.globalAlpha = 1;
    g.globalAlpha = .10; g.globalCompositeOperation = 'lighter'; g.filter = 'sepia(1) saturate(6) hue-rotate(-50deg)'; g.drawImage(buf, 3, 0); g.filter = 'none'; g.globalAlpha = 1;   // warm fringe
    g.globalCompositeOperation = 'source-over'; g.drawImage(scanTex(), 0, 0);
    const gr = noiseTex('vhs', 4, 26, 11)[f % 4]; g.globalCompositeOperation = 'overlay'; g.drawImage(gr, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
    vignette(g, .45);
  }
}
