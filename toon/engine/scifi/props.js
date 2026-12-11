// props.js — prop library (original drawings). drawProp(name, x, y, t, opts): origin = bottom-centre of the prop, ~120 px tall at scale 1.
// Names the screenplay may use: mug, coffee, soup, horse, box, paper, stamp, toothbrush, tie, mint, phone, book, plant, toaster, lamp,
// burger, cake, gift, key, bag, ball, bottle, laptop, clock, sign, star, heart, rocket, gadget, letter, camera, umbrella, flower, pizza
import { clamp, TAU } from '/core/lib.js';
import { INK, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text } from './toon.js';

const W = '#ffffff';
export const PROPS = ['peg', 'scarf', 'cap', 'crown', 'scroll', 'bread', 'pie', 'ticket', 'map', 'jar', 'bell', 'lantern', 'pillow', 'portrait', 'calendar', 'shadow', 'stone', 'coin', 'quill', 'mug', 'coffee', 'soup', 'horse', 'box', 'paper', 'stamp', 'toothbrush', 'tie', 'mint', 'phone', 'book', 'plant', 'toaster', 'lamp', 'burger', 'cake', 'gift', 'key', 'bag', 'ball', 'bottle', 'laptop', 'clock', 'sign', 'star', 'heart', 'rocket', 'gadget', 'letter', 'camera', 'umbrella', 'flower', 'pizza'];

function steam(x, y, t) { for (let i = 0; i < 3; i++) { const u = (t * .8 + i / 3) % 1; stroke(spline([[x - 20 + i * 20, y - u * 50], [x - 10 + i * 20, y - 25 - u * 50], [x - 20 + i * 20, y - 50 - u * 50]], false), 5, { alpha: 1 - u }); } }

export function drawProp(name, x, y, t, o = {}) {
  push(); translate(x, y);
  switch (name) {
    case 'mug': case 'coffee':
      shape(rr(-38, -90, 76, 90, 14), { fill: o.col || '#f7f3ea' }); shape(arc(40, -50, 22, 24, -Math.PI / 2, Math.PI / 2, 12), { closed: false, fill: null });
      fillOnly(ell(0, -84, 30, 7, 18), '#6b3e26'); steam(0, -100, t); break;
    case 'soup':
      shape([...arc(0, -50, 90, 50, 0, Math.PI, 20)], { fill: '#f08a24' }); shape(ell(0, -50, 90, 18, 30), { fill: '#ffcf4a' });
      for (let i = 0; i < 4; i++) dot(-50 + i * 32, -52 + (i % 2) * 6, 7, '#5f9e6e'); steam(0, -70, t); break;
    case 'horse': {   // a very small horse (original): bean body, stick legs, mane
      const b = Math.sin(t * TAU * 2) * 3;
      for (const lx of [-34, -14, 18, 36]) stroke([[lx, -40], [lx, 0]], 7);
      shape(ell(0, -55 + b, 50, 26, 26), { fill: '#c98a62' });
      shape(noodle([36, -62 + b], [56, -110 + b], -6, 22, 18), { fill: '#c98a62' });
      shape(ell(66, -112 + b, 24, 16, 20), { fill: '#c98a62' });
      shape(spline([[44, -128 + b], [30, -100 + b], [38, -80 + b], [50, -100 + b]]), { fill: '#5a3a2a' });
      dot(72, -118 + b, 4); stroke([[-50, -60 + b], [-70, -40 + b]], 8); break;
    }
    case 'box': shape(rect(-90, -120, 180, 120), { fill: '#e8c48a' }); stroke([[-90, -90], [90, -90]], 5); shape(rect(-20, -120, 40, 30), { fill: '#d23c3c' }); break;
    case 'paper': case 'letter': shape([[-70, -150], [50, -150], [70, -130], [70, 0], [-70, 0]], { fill: W }); for (let i = 0; i < 5; i++) stroke([[-50, -120 + i * 22], [50 - (i % 2) * 30, -120 + i * 22]], 4); break;
    case 'stamp': shape(rr(-40, -40, 80, 40, 8), { fill: '#d23c3c' }); shape(rr(-14, -110, 28, 72, 10), { fill: '#7d4a2a' }); shape(ell(0, -116, 28, 18, 18), { fill: '#7d4a2a' }); break;
    case 'toothbrush': shape(rr(-8, -130, 16, 130, 8), { fill: '#3e7cb1' }); shape(rr(-12, -160, 24, 34, 6), { fill: W }); break;
    case 'tie': shape([[-14, -130], [14, -130], [8, -112], [20, -20], [0, 0], [-20, -20], [-8, -112]], { fill: '#d23c3c' }); break;
    case 'mint': shape(ell(0, -30, 32, 30, 24), { fill: W }); for (let i = 0; i < 3; i++) shape(arc(0, -30, 30, 28, i * 2.1, i * 2.1 + 1.2, 8), { closed: false, fill: null, line: '#e8637a', lw: 8 }); break;
    case 'phone': shape(rr(-36, -140, 72, 140, 14), { fill: '#2b2b38' }); fillOnly(rr(-28, -128, 56, 108, 6), '#7fd1c2'); break;
    case 'book': shape(rr(-70, -40, 140, 40, 6), { fill: '#3e7cb1' }); shape(rr(-66, -80, 132, 40, 6), { fill: '#d23c3c' }); break;
    case 'plant': shape([[-40, -70], [40, -70], [30, 0], [-30, 0]], { fill: '#c96f3a' }); for (const a of [-.6, 0, .6]) shape(ell(Math.sin(a) * 50, -120 + Math.abs(a) * 30, 18, 46, 16), { fill: '#5f9e6e' }); break;
    case 'toaster': shape(rr(-80, -110, 160, 110, 26), { fill: '#c0c6cf' }); stroke([[-40, -110], [-40, -96]], 8); stroke([[30, -110], [30, -96]], 8); shape(rr(70, -70, 20, 14, 4), { fill: '#2b2b38' }); break;
    case 'lamp': shape([[-50, -180], [50, -180], [70, -110], [-70, -110]], { fill: '#ffcf4a' }); stroke([[0, -110], [0, -10]], 8); shape(ell(0, -8, 50, 10, 18), { fill: '#2b2b38' }); break;
    case 'burger': shape(arc(0, -60, 80, 50, Math.PI, TAU, 16), { fill: '#e0a050' }); shape(rr(-84, -64, 168, 16, 6), { fill: '#5f9e6e' }); shape(rr(-80, -50, 160, 24, 10), { fill: '#6b3e26' }); shape(rr(-80, -28, 160, 28, 12), { fill: '#e0a050' }); break;
    case 'cake': shape(rr(-80, -80, 160, 80, 8), { fill: '#ff8fb1' }); shape(rr(-80, -92, 160, 24, 10), { fill: W }); stroke([[0, -92], [0, -130]], 8); shape(ell(0, -140, 8, 12, 12), { fill: '#ffcf4a' }); break;
    case 'gift': shape(rect(-70, -110, 140, 110), { fill: '#7b6cff' }); shape(rect(-12, -110, 24, 110), { fill: '#ffcf4a' }); shape(ell(-22, -122, 22, 14, 14), { fill: '#ffcf4a' }); shape(ell(22, -122, 22, 14, 14), { fill: '#ffcf4a' }); break;
    case 'key': shape(ell(-40, -40, 30, 30, 20), { fill: '#ffcf4a' }); shape(rect(-12, -48, 90, 16), { fill: '#ffcf4a' }); shape(rect(56, -40, 12, 24), { fill: '#ffcf4a' }); break;
    case 'bag': shape(rr(-70, -110, 140, 110, 18), { fill: '#b05ab8' }); shape(arc(0, -110, 40, 40, Math.PI, TAU, 12), { closed: false, fill: null }); break;
    case 'ball': shape(ell(0, -60, 60, 60, 30), { fill: '#f26b5b' }); stroke(arc(0, -60, 60, 20, 0, Math.PI, 14), 5); break;
    case 'bottle': shape(spline([[-30, 0], [-34, -90], [-14, -120], [-12, -160], [12, -160], [14, -120], [34, -90], [30, 0]]), { fill: '#7fd1c2' }); break;
    case 'laptop': shape([[-90, 0], [90, 0], [70, -16], [-70, -16]], { fill: '#8a90a0' }); shape(rr(-70, -120, 140, 100, 8), { fill: '#2b2b38' }); fillOnly(rr(-60, -110, 120, 80, 4), '#9ad1a0'); break;
    case 'clock': shape(ell(0, -70, 66, 66, 36), { fill: W }); { const a = t * TAU / 12, b = t * TAU / 60; stroke([[0, -70], [Math.sin(b) * 50, -70 - Math.cos(b) * 50]], 6); stroke([[0, -70], [Math.sin(a) * 34, -70 - Math.cos(a) * 34]], 8); } break;
    case 'sign': stroke([[0, 0], [0, -160]], 10); shape(rr(-90, -230, 180, 80, 12), { fill: '#3e7cb1' }); if (o.label) text(o.label, 0, -190, { font: '800 30px "Baloo 2"', fill: W }); break;
    case 'star': { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 28 : 64; p.push([Math.cos(a) * r, -64 + Math.sin(a) * r]); } shape(p, { fill: '#ffcf4a' }); break; }
    case 'heart': shape(spline([[0, -10], [-60, -60], [-50, -110], [0, -90], [50, -110], [60, -60]]), { fill: '#f26b5b' }); break;
    case 'rocket': shape(spline([[0, -170], [30, -110], [30, -30], [-30, -30], [-30, -110]]), { fill: W }); shape([[-30, -60], [-60, -10], [-30, -30]], { fill: '#d23c3c' }); shape([[30, -60], [60, -10], [30, -30]], { fill: '#d23c3c' }); shape(ell(0, -110, 14, 14, 16), { fill: '#7fd1c2' }); break;
    case 'gadget': shape(rr(-60, -80, 120, 80, 16), { fill: '#8a90a0' }); shape(ell(0, -40, 24, 24, 20), { fill: '#b7ff5a', alpha: .9 }); break;
    case 'camera': shape(rr(-80, -90, 160, 90, 14), { fill: '#2b2b38' }); shape(ell(0, -45, 32, 32, 24), { fill: '#7fd1c2' }); shape(rect(-60, -104, 40, 16), { fill: '#2b2b38' }); break;
    case 'umbrella': shape(arc(0, -150, 90, 60, Math.PI, TAU, 18), { fill: '#f26b5b' }); stroke([[0, -150], [0, -10]], 7); stroke(arc(12, -10, 12, 12, 0, Math.PI, 8), 7); break;
    case 'flower': stroke([[0, 0], [0, -100]], 7); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; shape(ell(Math.cos(a) * 22, -120 + Math.sin(a) * 22, 16, 16, 12), { fill: '#ff8fb1' }); } shape(ell(0, -120, 14, 14, 12), { fill: '#ffcf4a' }); break;
    case 'pizza': shape([[0, -10], [-70, -140], [70, -140]], { fill: '#ffcf4a' }); shape(rr(-74, -150, 148, 18, 8), { fill: '#e0a050' }); for (const [a, b] of [[-20, -110], [15, -80], [5, -120]]) shape(ell(a, b, 10, 10, 10), { fill: '#d23c3c' }); break;
    case 'crown': shape([[-70, 0], [70, 0], [80, -80], [40, -40], [20, -100], [0, -44], [-20, -100], [-40, -40], [-80, -80]], { fill: '#e8b830' }); for (const x of [-40, 0, 40]) shape(ell(x, -16, 9, 9, 10), { fill: x ? '#3e7cb1' : '#d23c3c', lw: 4 }); break;
    case 'scroll': shape(rr(-70, -150, 140, 150, 6), { fill: '#f4e8c8' }); shape(ell(0, -150, 80, 14, 16), { fill: '#e8d2a0' }); shape(ell(0, 0, 80, 14, 16), { fill: '#e8d2a0' }); for (let i = 0; i < 4; i++) stroke([[-46, -120 + i * 26], [46 - (i % 2) * 24, -120 + i * 26]], 4); shape(ell(30, -24, 16, 16, 12), { fill: '#d23c3c', lw: 4 }); break;
    case 'bread': shape(ell(0, -40, 90, 40, 24), { fill: '#e0a050' }); for (let i = -1; i <= 1; i++) stroke([[i * 30 - 12, -66], [i * 30 + 12, -50]], 5); break;
    case 'pie': shape([...arc(0, -40, 90, 40, 0, Math.PI, 16)], { fill: '#c98a62' }); shape(ell(0, -40, 90, 22, 24), { fill: '#e0a050' }); for (let i = -1; i <= 1; i++) stroke([[i * 30 - 10, -46], [i * 30 + 10, -36]], 4); steam(0, -60, t); break;
    case 'ticket': shape(rr(-80, -90, 160, 90, 8), { fill: '#ffe08a' }); stroke([[30, -90], [30, 0]], 3); for (let i = 0; i < 2; i++) stroke([[-60, -60 + i * 26], [10, -60 + i * 26]], 4); if (o.label) text(o.label, -16, -30, { font: '800 20px "Baloo 2"' }); break;
    case 'map': shape([[-90, -130], [-30, -110], [30, -130], [90, -110], [90, 0], [30, -20], [-30, 0], [-90, -20]], { fill: '#e8d2a0' }); stroke([[-30, -110], [-30, 0]], 3); stroke([[30, -130], [30, -20]], 3); stroke(spline([[-70, -40], [-20, -80], [40, -50], [70, -90]], false), 4, { line: '#d23c3c' }); break;
    case 'jar': shape(rr(-50, -120, 100, 120, 18), { fill: '#bfe9ffcc' }); shape(rr(-40, -140, 80, 26, 6), { fill: '#a0744a' }); shape(ell(0, -12, 30, 10, 12), { fill: '#7d4a2a', lw: 4 }); break;
    case 'bell': shape(spline([[-60, 0], [-50, -60], [-30, -110], [0, -124], [30, -110], [50, -60], [60, 0]]), { fill: '#e0b040' }); shape(ell(0, 4, 16, 16, 10), { fill: '#8a6a2a', lw: 4 }); break;
    case 'lantern': { const k = .8 + .2 * Math.sin(t * 6); stroke(arc(0, -150, 30, 30, Math.PI, TAU, 8), 5); shape(rr(-44, -150, 88, 140, 14), { fill: '#3a3a48' }); fillOnly(rr(-32, -136, 64, 112, 10), '#ffcf4a', { alpha: k }); shape(rect(-50, -14, 100, 14), { fill: '#3a3a48', lw: 4 }); break; }
    case 'pillow': shape(spline([[-90, -10], [-100, -70], [-80, -110], [0, -100], [80, -110], [100, -70], [90, -10], [0, -20]]), { fill: o.col || '#ff8fb1' }); stroke([[-60, -60], [60, -60]], 3, { alpha: .5 }); break;
    case 'portrait': shape(rr(-90, -170, 180, 170, 6), { fill: '#e0b040' }); shape(rr(-70, -150, 140, 130, 4), { fill: '#e8d2a0', shade: () => { shape(ell(0, -100, 34, 38, 16), { fill: '#f2c9a0', lw: 4 }); shape([[-30, -128], [30, -128], [36, -160], [12, -140], [0, -166], [-12, -140], [-36, -160]], { fill: '#e8b830', lw: 3 }); } }); break;
    case 'calendar': shape(rr(-80, -160, 160, 160, 8), { fill: W }); shape(rr(-80, -160, 160, 44, 8), { fill: '#d23c3c' }); for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) shape(rect(-64 + k * 34, -100 + r * 30, 24, 20), { fill: '#f4f1ea', lw: 3 }); break;
    case 'shadow': fillOnly(spline([[-30, 0], [-40, -90], [-24, -150], [0, -176], [24, -150], [40, -90], [30, 0]]), '#1b1422', { alpha: .55 + .2 * Math.sin(t * 3), boil: .4 }); break;
    case 'stone': shape(spline([[-70, 0], [-80, -50], [-30, -90], [40, -80], [80, -30], [70, 0]]), { fill: '#9aa3ad' }); break;
    case 'coin': shape(ell(0, -50, 46, 46, 24), { fill: '#e0b040' }); shape(ell(0, -50, 30, 30, 18), { fill: '#f0c860', lw: 4 }); break;
    case 'quill': shape(spline([[0, 0], [10, -60], [40, -150], [20, -170], [0, -100]]), { fill: W }); stroke([[0, 0], [24, -150]], 3); break;
    case 'peg': shape(rr(-18, -150, 36, 150, 10), { fill: '#c8a070' }); stroke([[0, -150], [0, -40]], 3); shape(ell(0, -110, 14, 10, 10), { fill: '#f2c9a0', lw: 3 }); stroke(arc(0, -106, 8, 5, 0, Math.PI, 6), 3); break;
    case 'scarf': { const sw = Math.sin(t * 2) * 8; shape(spline([[-90, -120], [90, -130], [80, -100], [-80, -92]]), { fill: '#d23c3c' }); shape([[30, -110], [60, -110], [70 + sw, 0], [36 + sw, 0]], { fill: '#d23c3c' }); for (let i = 0; i < 4; i++) stroke([[38 + sw + i * 9, 0], [38 + sw + i * 9, 16]], 4); break; }
    case 'cap': shape([[-80, 0], [-120, -110], [-40, -30], [0, -120], [40, -30], [120, -110], [80, 0]], { fill: '#d23c3c', shade: () => fillOnly([[0, -120], [40, -30], [120, -110], [80, 0], [0, 0]], '#ffcf4a', { boil: .3 }) }); shape(ell(-120, -116, 14, 14, 10), { fill: '#ffcf4a', lw: 4 }); break;
    case 'nose': shape(spline([[-20, 0], [-10, -80], [20, -110], [40, -60], [50, -10], [20, 6]]), { fill: '#f2c9a0' }); break;
    default: shape(rr(-60, -100, 120, 100, 16), { fill: '#c0c6cf' }); if (o.label) text(o.label, 0, -50, { font: '800 26px "Baloo 2"' });
  }
  pop();
}
