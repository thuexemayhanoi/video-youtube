// propkit — bộ công cụ dùng chung cho đạo cụ DC (kênh kinh dị). Procedural 100%, không tải tài sản ngoài.
// Texture canvas: giấy cũ, chữ viết tay/đánh máy/in, gỗ, kim loại gỉ, da, vải, các-tông. Hình học: lathe, ống, hộp bo, tờ giấy cong.
// present(): đặt đạo cụ lên bề mặt (bàn gỗ, tuyết, đất, sàn, lab...), dựng đèn điện ảnh + camera 3/4 cận, tự canh khung.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function makePK(K) {
  const { THREE, rng } = K;
  const P = {};

  // ---------------------------------------------------------------- vẽ canvas cơ bản
  P.blotch = (g, w, h, n, col, rMin, rMax, a, seed = 1) => {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h, rad = rMin + r() * (rMax - rMin);
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, col.replace('A', (a * (.4 + r() * .6)).toFixed(3))); gr.addColorStop(1, col.replace('A', '0'));
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  };
  P.speck = (g, w, h, n, col, s = 1.5, seed = 2) => { const r = rng(seed); g.fillStyle = col; for (let i = 0; i < n; i++) g.fillRect(r() * w, r() * h, r() * s + .5, r() * s + .5); };
  P.edgeBurn = (g, w, h, col = 'rgba(70,45,15,A)', a = .5, k = .55) => {
    const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * k * .5, w / 2, h / 2, Math.max(w, h) * .75);
    gr.addColorStop(0, col.replace('A', '0')); gr.addColorStop(1, col.replace('A', a)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  };
  // giấy cũ: nền + vết ố + xơ giấy + cháy mép
  P.paperBase = (g, w, h, { color = '#e8dcbc', age = .5, seed = 3, fibers = true } = {}) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    P.blotch(g, w, h, 18, 'rgba(150,110,50,A)', w * .03, w * .18, .18 * age + .03, seed);
    P.blotch(g, w, h, 8, 'rgba(255,250,235,A)', w * .05, w * .2, .12, seed + 7);
    if (fibers) { const r = rng(seed + 3); g.strokeStyle = 'rgba(120,95,60,.08)'; g.lineWidth = 1;
      for (let i = 0; i < w * .4; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 14, y + (r() - .5) * 14); g.stroke(); } }
    P.speck(g, w, h, w * age * .4, 'rgba(90,60,30,.35)', 1.6, seed + 5);
    P.edgeBurn(g, w, h, 'rgba(110,75,30,A)', .25 + age * .45);
  };
  P.fold = (g, w, h, vertical = true, at = .5) => {
    g.save(); const x = vertical ? w * at : 0, y = vertical ? 0 : h * at;
    const gr = vertical ? g.createLinearGradient(x - 6, 0, x + 6, 0) : g.createLinearGradient(0, y - 6, 0, y + 6);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.45, 'rgba(60,40,20,.22)'); gr.addColorStop(.55, 'rgba(255,250,240,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; vertical ? g.fillRect(x - 6, 0, 12, h) : g.fillRect(0, y - 6, w, 12); g.restore();
  };
  P.ruled = (g, w, h, step, top, col = 'rgba(90,120,170,.35)', margin = null) => {
    g.strokeStyle = col; g.lineWidth = 1.2; for (let y = top; y < h - 6; y += step) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    if (margin) { g.strokeStyle = 'rgba(190,70,70,.45)'; g.beginPath(); g.moveTo(margin, 0); g.lineTo(margin, h); g.stroke(); }
  };
  P.chars = t => t.normalize('NFC').match(/\P{M}\p{M}*/gu) || [];
  // chữ viết tay đọc được (serif nghiêng + rung từng ký tự)
  P.hand = (g, text, x, y, size, col = '#1c2440', seed = 5, { font = '"DejaVu Serif"', slant = -.18, jit = 1 } = {}) => {
    const r = rng(seed); g.save(); g.fillStyle = col; let cx = x;
    for (const ch of P.chars(text)) {
      const s = size * (.9 + r() * .2); g.font = `italic ${s}px ${font}`;
      g.save(); g.translate(cx, y + (r() - .5) * size * .12 * jit); g.rotate((r() - .5) * .14 * jit); g.transform(1, 0, slant, 1, 0, 0);
      g.globalAlpha = .75 + r() * .25; g.fillText(ch, 0, 0); g.restore();
      cx += g.measureText(ch).width * (.92 + r() * .1);
    }
    g.restore(); return cx;
  };
  // chữ viết tay không đọc được: các "từ" là nét lượn liên tục
  P.scribble = (g, x, y, w, lines, lh, col = 'rgba(30,35,70,.8)', seed = 9, size = 1) => {
    const r = rng(seed); g.save(); g.strokeStyle = col; g.lineWidth = 1.3 * size; g.lineCap = 'round';
    for (let l = 0; l < lines; l++) {
      let cx = x + (l === 0 ? lh * .8 : 0); const yy = y + l * lh, end = x + w * (l === lines - 1 ? .35 + r() * .4 : .9 + r() * .1);
      while (cx < end) {
        const ww = (12 + r() * 40) * size; g.beginPath(); g.moveTo(cx, yy);
        for (let t = 0; t < ww; t += 2.2 * size) { const a = (3 + r() * 6) * size * (r() < .1 ? 2 : 1); g.lineTo(cx + t, yy - Math.abs(Math.sin(t * .55 / size + r())) * a + r() * 1.5); }
        g.stroke(); cx += ww + (6 + r() * 6) * size;
      }
    }
    g.restore();
  };
  // chữ đánh máy: monospace, mực không đều
  P.typed = (g, text, x, y, size, col = '20,20,22', seed = 11, font = '"DejaVu Sans Mono", monospace') => {
    const r = rng(seed); g.save(); g.font = `${size}px ${font}`; let cx = x; const cw = g.measureText('M').width;
    for (const ch of P.chars(text)) { g.fillStyle = `rgba(${col},${(.55 + r() * .45).toFixed(2)})`; g.fillText(ch, cx + (r() - .5) * .6, y + (r() - .5) * .8); cx += cw; }
    g.restore();
  };
  // các dòng chữ in giả (thanh xám mờ) — văn bản không đọc được
  P.fakeText = (g, x, y, w, lines, lh, col = 'rgba(30,30,30,.55)', seed = 13, hh = .45) => {
    const r = rng(seed); g.fillStyle = col;
    for (let l = 0; l < lines; l++) { let cx = x; const end = x + w * (r() < .12 ? .5 + r() * .4 : 1);
      while (cx < end - 6) { const ww = Math.min(end - cx, 6 + r() * 34); g.fillRect(cx, y + l * lh, ww, lh * hh); cx += ww + 4 + r() * 3; } }
  };
  P.stamp = (g, text, x, y, size, col = 'rgba(170,30,30,.8)', rot = -.12, box = true) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.font = `bold ${size}px "Liberation Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(text).width; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = size * .1;
    if (box) g.strokeRect(-tw / 2 - size * .35, -size * .7, tw + size * .7, size * 1.4);
    g.fillText(text, 0, size * .05);
    g.globalCompositeOperation = 'destination-out'; P.speck(g, tw * 2, size * 2, 120, 'rgba(0,0,0,.6)', 2.5, 77); g.restore();
  };

  // ảnh đen trắng phong cảnh (không người): kind 0 núi, 1 rừng, 2 biển, 3 nhà, 4 đường làng, 5 nhòe
  P.photo = (g, x, y, w, h, kind = 0, seed = 1, tone = [235, 228, 210]) => {
    const r = rng(seed); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const sky = g.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, '#9a9a96'); sky.addColorStop(1, '#5e5e5a'); g.fillStyle = sky; g.fillRect(x, y, w, h);
    const hz = y + h * (.45 + r() * .15);
    if (kind === 0) { g.fillStyle = '#4a4a48'; g.beginPath(); g.moveTo(x, hz); for (let i = 0; i <= 10; i++) g.lineTo(x + w * i / 10, hz - (r() * .3 + (i % 3 === 1 ? .25 : .05)) * h); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.fill();
      g.fillStyle = '#d8d8d2'; g.fillRect(x, hz + h * .1, w, h); }
    if (kind === 1) { g.fillStyle = '#7a7a76'; g.fillRect(x, hz, w, h); for (let i = 0; i < 40; i++) { const tx = x + r() * w, th = h * (.2 + r() * .35); g.fillStyle = `rgb(${40 + r() * 30},${40 + r() * 30},${38 + r() * 30})`; g.beginPath(); g.moveTo(tx, hz - th); g.lineTo(tx - th * .2, hz + h * .05); g.lineTo(tx + th * .2, hz + h * .05); g.fill(); } }
    if (kind === 2) { g.fillStyle = '#3e3e3c'; g.fillRect(x, hz, w, h); g.strokeStyle = 'rgba(220,220,215,.35)'; for (let i = 0; i < 20; i++) { const yy = hz + r() * h * .5; g.beginPath(); g.moveTo(x + r() * w, yy); g.lineTo(x + r() * w, yy); g.stroke(); }
      g.fillStyle = '#2a2a28'; g.fillRect(x + w * .7, hz - h * .2, w * .04, h * .2); g.beginPath(); g.moveTo(x + w * .68, hz - h * .2); g.lineTo(x + w * .72, hz - h * .27); g.lineTo(x + w * .76, hz - h * .2); g.fill(); }
    if (kind === 3) { g.fillStyle = '#6a6a66'; g.fillRect(x, hz, w, h); g.fillStyle = '#2e2e2c'; const hx = x + w * (.3 + r() * .2), hw = w * .35, hh = h * .28; g.fillRect(hx, hz - hh, hw, hh);
      g.beginPath(); g.moveTo(hx - hw * .08, hz - hh); g.lineTo(hx + hw / 2, hz - hh - h * .16); g.lineTo(hx + hw * 1.08, hz - hh); g.fill(); g.fillStyle = '#c8c8c0'; g.fillRect(hx + hw * .2, hz - hh * .7, hw * .12, hh * .25); g.fillRect(hx + hw * .65, hz - hh * .7, hw * .12, hh * .25); }
    if (kind === 4) { g.fillStyle = '#5a5a56'; g.fillRect(x, hz, w, h); g.fillStyle = '#a8a8a2'; g.beginPath(); g.moveTo(x + w * .45, hz); g.lineTo(x + w * .55, hz); g.lineTo(x + w * .9, y + h); g.lineTo(x + w * .1, y + h); g.fill();
      for (let i = 0; i < 6; i++) { g.fillStyle = '#2a2a28'; const px = x + w * (.1 + i * .16); g.fillRect(px, hz - h * .25, w * .015, h * .3); } }
    if (kind === 5) { P.blotch(g, w * 2, h * 2, 12, 'rgba(30,30,30,A)', w * .1, w * .4, .5, seed); }
    P.speck(g, x + w, y + h, w * h * .02, 'rgba(255,255,255,.12)', 1.2, seed + 9); P.speck(g, x + w, y + h, w * h * .02, 'rgba(0,0,0,.18)', 1.2, seed + 8);
    const v = g.createRadialGradient(x + w / 2, y + h / 2, w * .2, x + w / 2, y + h / 2, w * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = v; g.fillRect(x, y, w, h);
    g.fillStyle = `rgba(${tone[0] - 60},${tone[1] - 80},${tone[2] - 120},.12)`; g.fillRect(x, y, w, h); g.restore();
  };
  // ký hiệu mật mã tự sáng tác (không chép mật mã vụ án thật): mỗi glyph là tổ hợp nét
  P.glyph = (g, x, y, s, code) => {
    const c = code % 7, d = Math.floor(code / 7) % 5; g.beginPath(); const h = s / 2;
    if (c === 0) g.arc(x, y, h * .8, 0, 7); if (c === 1) { g.moveTo(x - h, y + h); g.lineTo(x, y - h); g.lineTo(x + h, y + h); g.closePath(); }
    if (c === 2) g.rect(x - h * .8, y - h * .8, h * 1.6, h * 1.6); if (c === 3) { g.moveTo(x - h, y - h); g.lineTo(x + h, y + h); g.moveTo(x + h, y - h); g.lineTo(x - h, y + h); }
    if (c === 4) { g.moveTo(x, y - h); g.lineTo(x, y + h); g.moveTo(x - h, y); g.arc(x, y, h, Math.PI, 0); }
    if (c === 5) { g.moveTo(x - h, y + h); g.lineTo(x - h, y - h); g.lineTo(x + h, y + h); g.lineTo(x + h, y - h); }
    if (c === 6) { g.moveTo(x - h, y - h * .3); g.lineTo(x + h, y - h * .3); g.moveTo(x - h, y + h * .4); g.lineTo(x + h, y + h * .4); g.moveTo(x, y - h); g.lineTo(x, y + h); }
    g.stroke(); g.beginPath();
    if (d === 1) { g.arc(x, y, h * .18, 0, 7); g.fill(); } if (d === 2) { g.moveTo(x - h, y - h * 1.1); g.lineTo(x + h, y - h * 1.1); g.stroke(); }
    if (d === 3) { g.arc(x + h * .9, y - h * .9, h * .15, 0, 7); g.fill(); } if (d === 4) { g.moveTo(x - h * .6, y + h * 1.1); g.lineTo(x + h * .6, y + h * 1.1); g.stroke(); }
  };

  // ---------------------------------------------------------------- texture vật liệu
  P.tex = (key, w, h, draw, o) => K.canvasTex('pk_' + key, w, h, draw, o);
  P.woodTex = (key, base = '#7a5032', dark = '#4a2c18', { w = 512, h = 512, seed = 21, knots = 2, planks = 0, scale = 1 } = {}) => P.tex(key, w, h, (g) => {
    const cb = new K.THREE.Color(base).convertLinearToSRGB(), cd = new K.THREE.Color(dark).convertLinearToSRGB(), img = g.createImageData(w, h), D = img.data, n1 = K.noise1, r = rng(seed);
    const kn = [...Array(knots)].map(() => [r() * w, r() * h, 10 + r() * 20]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let yy = y + n1(x * .003, seed) * 7 + n1(x * .02, seed + 3) * 1.5;
      for (const [kx, ky, kr] of kn) { const dx = (x - kx) / 3, dy = y - ky, d2 = dx * dx + dy * dy; if (d2 < kr * kr * 9) yy += (dy >= 0 ? 1 : -1) * kr * Math.exp(-d2 / (kr * kr * 2)); }
      let v = n1(yy * .05 * scale, seed + 1) * .5 + .5; v = Math.pow(v, 1.5) * .6 + (n1(yy * .4 * scale, seed + 2) * .5 + .5) * .28 + (n1(x * .5 + yy * 3.1, seed + 4) * .5 + .5) * .12;
      const i = (y * w + x) * 4; D[i] = (cb.r + (cd.r - cb.r) * v) * 255; D[i + 1] = (cb.g + (cd.g - cb.g) * v) * 255; D[i + 2] = (cb.b + (cd.b - cb.b) * v) * 255; D[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    if (planks) { g.strokeStyle = 'rgba(10,5,2,.7)'; g.lineWidth = 3; for (let i = 0; i <= planks; i++) { const y = i * h / planks; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      const xo = (r() * .8 + .1) * w; g.beginPath(); g.moveTo(xo, y); g.lineTo(xo, y + h / planks); g.stroke(); } }
    P.blotch(g, w, h, 8, 'rgba(10,5,0,A)', 30, 120, .12, seed + 1);
  });
  P.rustTex = (key, base = '#3a3634', amt = .5, seed = 31) => P.tex(key, 256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); P.speck(g, w, h, 900, 'rgba(255,255,255,.04)', 2, seed);
    P.blotch(g, w, h, 30 * amt, 'rgba(140,60,20,A)', 6, 40, .7, seed + 1); P.blotch(g, w, h, 20 * amt, 'rgba(90,40,15,A)', 4, 20, .8, seed + 2);
    P.speck(g, w, h, 600 * amt, 'rgba(170,80,30,.5)', 2, seed + 3);
  });
  P.leatherTex = (key, base = '#5a3520', seed = 41) => P.tex(key, 256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); P.speck(g, w, h, 4000, 'rgba(0,0,0,.12)', 2, seed); P.speck(g, w, h, 1500, 'rgba(255,230,200,.06)', 2, seed + 1);
    const r = rng(seed + 2); g.strokeStyle = 'rgba(20,10,5,.25)'; for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y + (r() - .5) * 10, x + 10 + r() * 30, y + (r() - .5) * 8); g.stroke(); }
    P.blotch(g, w, h, 12, 'rgba(255,220,180,A)', 20, 70, .1, seed + 3); P.edgeBurn(g, w, h, 'rgba(15,8,3,A)', .4);
  });
  P.fabricTex = (key, base = '#5b5f4a', seed = 51, step = 3) => P.tex(key, 256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); g.lineWidth = 1;
    for (let i = 0; i < w; i += step) { g.strokeStyle = `rgba(0,0,0,${.06 + (i % (step * 2) ? .04 : 0)})`; g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.05)'; g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    P.blotch(g, w, h, 14, 'rgba(0,0,0,A)', 10, 60, .15, seed); P.speck(g, w, h, 400, 'rgba(255,255,255,.08)', 1.5, seed + 1);
  });
  P.kraftTex = (key, base = '#a57c4c', seed = 61) => P.tex(key, 256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); P.speck(g, w, h, 3000, 'rgba(60,35,10,.2)', 1.5, seed); P.speck(g, w, h, 800, 'rgba(255,230,190,.15)', 1.5, seed + 1);
    P.blotch(g, w, h, 10, 'rgba(70,40,10,A)', 20, 80, .2, seed + 2);
  });
  P.noiseTex = (key, base, a = .1, seed = 71) => P.tex(key, 128, 128, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); P.speck(g, w, h, 1500, `rgba(0,0,0,${a})`, 2, seed); P.speck(g, w, h, 600, `rgba(255,255,255,${a * .6})`, 2, seed + 1); });

  P.wallTex = (kind) => P.tex('wall_' + kind, 512, 512, (g, w, h) => {
    if (kind === 'wood') { g.fillStyle = '#3b2a1c'; g.fillRect(0, 0, w, h); const r = rng(4); for (let x = 0; x < w; x += 64) { g.fillStyle = `hsl(28,30%,${14 + r() * 6}%)`; g.fillRect(x, 0, 62, h); }
      P.blotch(g, w, h, 20, 'rgba(0,0,0,A)', 20, 100, .3, 5); return; }
    if (kind === 'paper') { g.fillStyle = '#5a4e3c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(30,20,10,.25)'; g.lineWidth = 3; for (let x = 16; x < w; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 24; y < h; y += 64) for (let x = (y / 64 % 2) * 24; x < w; x += 48) { g.fillStyle = 'rgba(200,170,110,.12)'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
      P.blotch(g, w, h, 20, 'rgba(20,10,0,A)', 30, 120, .3, 6); return; }
    g.fillStyle = '#4a463f'; g.fillRect(0, 0, w, h); P.speck(g, w, h, 6000, 'rgba(0,0,0,.12)', 2, 7); P.blotch(g, w, h, 25, 'rgba(20,15,10,A)', 20, 140, .3, 8); P.blotch(g, w, h, 10, 'rgba(255,240,220,A)', 30, 120, .06, 9);
  });

  // ---------------------------------------------------------------- vật liệu
  P.M = {}; // cache vật liệu đơn sắc
  const soft = (m, kind) => { if (kind === 'cloth') { m.sheen = .25; m.sheenRoughness = .8; } return m; };
  P.m = (kind, color, o = {}) => { const k = kind + color + JSON.stringify(o); return P.M[k] || (P.M[k] = soft(K.mat(kind, color, o), kind)); };
  P.tm = (kind, map, o = {}) => { const m = soft(K.mat(kind, o.color || '#ffffff', o), kind); m.map = map; if (o.rough != null) m.roughness = o.rough; if (o.side) m.side = o.side; if (o.metal != null) m.metalness = o.metal; m.needsUpdate = true; return m; };
  P.paperMat = (map, o = {}) => { const m = new THREE.MeshStandardMaterial({ map, roughness: o.rough ?? .92, side: THREE.DoubleSide, color: o.color || '#d6cfbf' }); return m; };
  P.basic = (color) => new THREE.MeshBasicMaterial({ color });
  P.glow = (color, ei = 2) => { const m = new THREE.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: ei }); return m; };

  // ---------------------------------------------------------------- hình học
  P.mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = K.mesh(geo, mat); m.position.set(x, y, z); return m; };
  P.rbox = (w, h, d, r, mat, x = 0, y = 0, z = 0, seg = 2) => P.mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)), mat, x, y, z);
  P.lathe = (pts, mat, n = 32, x = 0, y = 0, z = 0) => P.mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), K.seg(n)), mat, x, y, z);
  P.tube = (pts, r, mat, n = 32, rs = 8, closed = false) => K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), n, r, rs, closed), mat);
  // quét mặt cắt elip dọc đường cong, bán kính thay đổi: rf(t) → r, sx(t)/sy(t) → co giãn mặt cắt; nắp tròn hai đầu
  P.sweep = (pts, rf, mat, { n = 40, rs = 14, sx = () => 1, sy = () => 1, caps = true, up = [0, 1, 0] } = {}) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), pos = [], idx = [], uv = [];
    const U = new THREE.Vector3(...up);
    for (let i = 0; i <= n; i++) { const t = i / n, c = curve.getPointAt(t), T = curve.getTangentAt(t).normalize();
      let N = new THREE.Vector3().crossVectors(T, U); if (N.lengthSq() < 1e-6) N.set(1, 0, 0); N.normalize(); const B = new THREE.Vector3().crossVectors(N, T).normalize();
      const r = rf(t);
      for (let j = 0; j <= rs; j++) { const a = j / rs * Math.PI * 2, x = Math.cos(a) * r * sx(t), y = Math.sin(a) * r * sy(t);
        pos.push(c.x + N.x * x + B.x * y, c.y + N.y * x + B.y * y, c.z + N.z * x + B.z * y); uv.push(j / rs, t); } }
    const row = rs + 1; for (let i = 0; i < n; i++) for (let j = 0; j < rs; j++) { const a = i * row + j, b = a + row; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    if (caps) for (const [i0, sgn] of [[0, -1], [n, 1]]) { const c = curve.getPointAt(i0 / n), T = curve.getTangentAt(i0 / n); const ci = pos.length / 3;
      pos.push(c.x + T.x * sgn * rf(i0 / n) * .5, c.y + T.y * sgn * rf(i0 / n) * .5, c.z + T.z * sgn * rf(i0 / n) * .5); uv.push(.5, i0 / n);
      for (let j = 0; j < rs; j++) { const a = i0 * row + j; sgn > 0 ? idx.push(a, ci, a + 1) : idx.push(a, a + 1, ci); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    return K.mesh(geo, mat);
  };
  // ụ tuyết/đất liền mạch với nền: lưới cao độ = tổng gauss, mép về 0. bumps: [[x, z, rx, rz, h], ...]
  P.drift = (w, d, bumps, mat, seg = 48, seed = 3) => {
    const geo = new THREE.PlaneGeometry(w, d, seg, seg); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, r = rng(seed);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); let y = 0;
      for (const [bx, bz, rx, rz, h] of bumps) y = Math.max(y, h * Math.exp(-(((x - bx) / rx) ** 2 + ((z - bz) / rz) ** 2)));
      const e = Math.min(1, (w / 2 - Math.abs(x)) / (w * .12), (d / 2 - Math.abs(z)) / (d * .12)); const yy = y * Math.max(0, e) + (r() - .5) * .004 * e; p.setY(i, yy > .012 ? yy : yy - .06); }
    geo.computeVertexNormals(); const m = K.mesh(geo, mat); m.userData.noFit = true; return m;
  };
  P.torus = (R, r, mat, x = 0, y = 0, z = 0, arc = Math.PI * 2, rs = 8, ts = 32) => P.mesh(new THREE.TorusGeometry(R, r, rs, K.seg(ts), arc), mat, x, y, z);
  P.cyl = (rt, rb, h, mat, x = 0, y = 0, z = 0, n = 24, open = false) => P.mesh(new THREE.CylinderGeometry(rt, rb, h, K.seg(n), 1, open), mat, x, y, z);
  P.box = (w, h, d, mat, x = 0, y = 0, z = 0) => P.mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  P.cone = (r, h, mat, x = 0, y = 0, z = 0, n = 24, open = false) => P.mesh(new THREE.ConeGeometry(r, h, K.seg(n), 1, open), mat, x, y, z);
  // tờ giấy nằm (mặt phẳng XZ) có cong/gợn nhẹ; map = canvas texture
  P.sheet = (w, h, mat, { curl = 0, wave = 0, crumple = 0, seg = 12, seed = 81, lift = .0008 } = {}) => {
    const geo = new THREE.PlaneGeometry(w, h, seg, seg); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, r = rng(seed);
    const bumps = [...Array(6)].map(() => [r() * w - w / 2, r() * h - h / 2, (r() - .3) * crumple]);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); let y = lift + curl * Math.pow((x / w) * 2, 2) * w * .5 * Math.max(0, x / w + .2) + wave * Math.sin(z / h * 6.3) * h * .02;
      for (const b of bumps) y += b[2] * Math.exp(-((x - b[0]) ** 2 + (z - b[1]) ** 2) / (w * w * .03)) * w * .08;
      if (crumple) y += (r() - .5) * crumple * w * .012;
      p.setY(i, y); }
    geo.computeVertexNormals(); const m = K.mesh(geo, mat); return m;
  };
  P.at = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (s !== 1) o.scale.setScalar(s); return o; };
  P.g = (...k) => K.group(...k);
  P.flame = (h = .03, col = '#ffb347') => { // ngọn lửa: lõi phát sáng + quầng
    const g = P.g(); const f = P.mesh(new THREE.SphereGeometry(h * .35, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff3c0' })); f.scale.set(1, 2.2, 1); f.position.y = h * .6; g.add(f);
    const halo = P.mesh(new THREE.SphereGeometry(h * .6, 10, 8), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .35, depthWrite: false })); halo.scale.set(1, 1.8, 1); halo.position.y = h * .7; halo.castShadow = false; g.add(halo);
    f.castShadow = false; return g;
  };

  // ---------------------------------------------------------------- bề mặt trình bày
  const SURF = {
    desk: (s) => { const t = P.woodTex('desk', '#6e4526', '#2c180a', { seed: 3, knots: 1, scale: 1.8 }); t.repeat.set(s / 1.4, s / 1.4); return { mat: P.tm('wood', t, { rough: .55 }), color: null }; },
    floor: (s) => { const t = P.woodTex('floor', '#4a3320', '#1c120a', { seed: 8, planks: 4 }); t.repeat.set(s / 1.8, s / 1.8); return { mat: P.tm('wood', t, { rough: .8 }) }; },
    deck: (s) => { const t = P.woodTex('deck', '#6b5a44', '#2a2018', { seed: 12, planks: 5 }); t.repeat.set(s / 1.5, s / 1.5); return { mat: P.tm('wood', t, { rough: .85 }) }; },
    snow: () => ({ mat: P.snowMat(), bumpy: .02 }),
    ground: (s) => { const t = P.noiseTex('dirt', '#3b3226', .25); t.repeat.set(s * 2, s * 2); return { mat: P.tm('ground', t, { rough: 1 }), bumpy: .01 }; },
    grass: (s) => { const t = P.noiseTex('grass', '#39422a', .3); t.repeat.set(s * 2, s * 2); return { mat: P.tm('ground', t, { rough: 1 }), bumpy: .015 }; },
    stone: (s) => { const t = P.noiseTex('stone', '#55524c', .25); t.repeat.set(s, s); return { mat: P.tm('stone', t, { rough: .9 }) }; },
    lab: () => ({ mat: P.m('plastic', '#d9dde0', { rough: .4 }) }),
    cobble: (s) => { const t = P.tex('cobble', 256, 256, (g, w, h) => { g.fillStyle = '#2a2a2c'; g.fillRect(0, 0, w, h); const r = rng(5);
      for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 16; x < w; x += 32) { g.fillStyle = `hsl(30,6%,${18 + r() * 14}%)`; g.beginPath(); g.ellipse(x + 16, y + 16, 14, 13, 0, 0, Math.PI * 2); g.fill(); } }); t.repeat.set(s * 2, s * 2); return { mat: P.tm('stone', t, { rough: .5 }) }; },
    felt: () => ({ mat: P.m('cloth', '#3a2f28') }),
    canvas: (s) => { const t = P.noiseTex('tentfloor', '#57554b', .18); t.repeat.set(s * 2, s * 2); return { mat: P.tm('ground', t, { rough: .95 }), bumpy: .006 }; },
    steel: () => ({ mat: P.m('metal', '#8a8c8e', { rough: .35 }) }),
  };

  P.snowMat = () => P.M._snow || (P.M._snow = P.tm('ground', P.noiseTex('snow', '#aeb8c8', .06), { rough: .9 }));
  P.SNOW = { surface: 'snow', env: 'night', snowfall: true, key: '#c4d2ff', keyI: 1.5, rimCol: '#9fb6ff', rimI: 1.4, fillCol: '#56627e', bokeh: false, light: { sunI: .5, fill: .25, sky: 0x6e7c9c, ground: 0x20242c } };
  // o: surface, az, el, fov, fit, env, key (màu đèn chính), keyI, rim, bokeh, light, times, update, aimY, extra(lights)
  P.present = (obj, o = {}) => {
    const G = new THREE.Group(); G.add(obj); obj.updateMatrixWorld(true);
    const fitBox = () => { const b = new THREE.Box3(); obj.traverse(m => { if (m.isMesh) { let p = m, skip = false; while (p) { if (p.userData.noFit) skip = true; p = p.parent; } if (!skip) b.expandByObject(m, false); } }); return b; };
    let box = fitBox(); const c0 = box.getCenter(new THREE.Vector3());
    obj.position.x -= c0.x; obj.position.z -= c0.z; obj.position.y -= box.min.y + (o.sink || 0); obj.updateMatrixWorld(true);
    box = fitBox(); const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
    const R = size.length() / 2;
    const az = o.az ?? .62, el = o.el ?? .5, fov = o.fov ?? 30, fit = o.fit ?? .86, asp = 16 / 9;
    const aim = new THREE.Vector3(ctr.x, ctr.y * (o.aimY ?? 1), ctr.z);
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const fwd = dir.clone().negate(), right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, fwd);
    const tV = Math.tan(fov * Math.PI / 360) * fit, tH = tV * asp; let d = 0;
    for (let i = 0; i < 8; i++) { const p = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(aim);
      const x = p.dot(right), y = p.dot(up), z = p.dot(fwd); d = Math.max(d, -z + Math.abs(x) / tH, -z + Math.abs(y) / tV); }
    d = Math.max(d, .12);
    const pos = aim.clone().addScaledVector(dir, d);
    // bề mặt
    const surf = o.surface ?? 'desk';
    if (surf !== 'none') {
      const S = Math.max(R * 30, 8), def = SURF[surf](S);
      const geo = new THREE.PlaneGeometry(S, S, def.bumpy ? 48 : 1, def.bumpy ? 48 : 1); geo.rotateX(-Math.PI / 2);
      if (def.bumpy) { const p = geo.attributes.position, r = rng(4); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), dd = Math.hypot(x, z);
        p.setY(i, (Math.sin(x * 2.1 + r()) * Math.cos(z * 1.7) * .5 + r() * .3) * def.bumpy * Math.min(1, dd / (R * 1.2 + .05))); } geo.computeVertexNormals(); }
      const f = new THREE.Mesh(geo, def.mat); f.receiveShadow = true; f.position.y = (o.surfY ?? 0) - .0012; G.add(f);
    }
    // đèn: key ấm (spot, bóng mềm) + rim lạnh
    const kd = Math.max(R * 4, .9), keyDir = new THREE.Vector3(...(o.keyDir || [-.55, .9, .45])).normalize();
    const spot = new THREE.SpotLight(o.key || '#ffc58a', (o.keyI ?? 3) * kd * kd, kd * 4, Math.min(.9, Math.atan(R * 2.6 / kd) + .15), .65, 2);
    spot.position.copy(aim).addScaledVector(keyDir, kd); spot.target.position.copy(aim); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.radius = 4; spot.shadow.bias = -.0003; spot.shadow.normalBias = .01; spot.shadow.camera.near = kd * .3; spot.shadow.camera.far = kd * 10;
    G.add(spot, spot.target);
    if (o.rim !== false) { const rim = new THREE.DirectionalLight(o.rimCol || '#8ea6ff', o.rimI ?? 1.6); rim.position.copy(aim).add(new THREE.Vector3(.6, .7, -1)); rim.target.position.copy(aim); G.add(rim, rim.target); }
    if (o.fill !== false) { const fl = new THREE.PointLight(o.fillCol || '#8a8a9a', (o.fillI ?? .25) * d * d * 4, d * 6, 2); fl.position.copy(pos).add(new THREE.Vector3(0, R, 0)); G.add(fl); }
    (o.extra || []).forEach(l => G.add(l));
    if (o.snowfall) { const n = 500, pp = new Float32Array(n * 3), r = rng(17); for (let i = 0; i < n; i++) { pp[i * 3] = aim.x + (r() - .5) * R * 3.5; pp[i * 3 + 1] = r() * R * 2.2; pp[i * 3 + 2] = aim.z + (r() - .5) * R * 3.5; }
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
      const dot = P.tex('flake', 32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
      const flakes = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#dfe6f2', map: dot, size: Math.max(.004, R * .012), transparent: true, opacity: .8, depthWrite: false })); G.add(flakes); }
    if (!o.wall && o.backdrop !== false && ['desk', 'floor', 'lab', 'stone', 'felt', 'steel', 'canvas', 'deck'].includes(surf)) {
      const back = fwd.clone().setY(0).normalize(), bd = new THREE.Mesh(new THREE.PlaneGeometry(R * 60, R * 30), P.tm('stone', P.wallTex(o.backWall || 'plaster'), { rough: 1, color: '#777777' }));
      bd.position.copy(aim).addScaledVector(back, R * 9 + .6); bd.position.y = R * 15 - .05; bd.lookAt(aim.x, bd.position.y, aim.z); G.add(bd); }
    if (o.wall) { const W = Math.max(R * 10, 2.5), wt = typeof o.wall === 'string' ? P.wallTex(o.wall) : P.wallTex('plaster');
      const wm = new THREE.Mesh(new THREE.PlaneGeometry(W, W * .6), P.tm('stone', wt, { rough: .95 })); wm.position.set(0, W * .3 - .01, box.min.z - (o.wallGap ?? .002)); wm.receiveShadow = true; G.add(wm); }
    // bokeh phía sau (ánh đèn xa, mờ bởi DOF)
    if (o.bokeh !== false) { const r = rng(o.seed || 9), back = fwd.clone().setY(0).normalize();
      for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(R * (.04 + r() * .05), 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(.07 + r() * .06, .7, .45 + r() * .3) }));
        b.position.copy(aim).addScaledVector(back, R * (7 + r() * 5)).addScaledVector(right, (r() - .5) * R * 14).add(new THREE.Vector3(0, R * (.5 + r() * 3), 0)); b.castShadow = false; G.add(b); } }
    return { object: G, view: { pos: pos.toArray(), aim: aim.toArray(), fov }, env: o.env || 'night', light: { sunI: .18, fill: .07, sky: 0x77727a, ground: 0x1a1410, rim: 0x9aa6c8, rimI: .6, ...(o.light || {}) },
      aper: o.aper ?? Math.min(8, Math.max(1.5, d * 4)), floor: false, times: o.times, update: o.update, _d: d };
  };
  return P;
}
