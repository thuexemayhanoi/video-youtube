// Thư viện chuyển động dùng lại: mỗi hàm trả về một "pose" (góc giải phẫu, radian) theo thời gian cục bộ.
// Trộn bằng blend([[poseA, w], [poseB, w]]); thêm lớp (add) cho thở, nhìn, lắc đầu. Không có trạng thái → render khung bất kỳ.
import { clamp, lerp, TAU } from '../util.js';

const JOINTS = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'hpL', 'hpR', 'knL', 'knR', 'anL', 'anR'];
const Z3 = [0, 0, 0];
export function blend(list) {
  const out = { rootY: 0 }; let W = 0;
  for (const [, w] of list) W += w; W = W || 1;
  for (const j of JOINTS) out[j] = [0, 0, 0];
  for (const [p, w0] of list) {
    const w = w0 / W; out.rootY += (p.rootY ?? 0) * w;
    for (const j of JOINTS) { const v = p[j] || Z3; out[j] = out[j].map((x, i) => x + (v[i] ?? 0) * w); }
  }
  return out;
}
export function add(base, layer, k = 1) {
  const o = { ...base, rootY: (base.rootY ?? 0) + (layer.rootY ?? 0) * k };
  for (const j of JOINTS) if (layer[j]) o[j] = (base[j] || Z3).map((x, i) => x + (layer[j][i] ?? 0) * k);
  return o;
}

// —— tư thế cơ bản ——
export const stand = () => ({ shL: [.05, 0, .08], shR: [.05, 0, .08], elL: [.25], elR: [.25], spine: [.02, 0, 0] });
export const idle = t => ({   // thở + lắc lư nhẹ
  rootY: -.004 + .004 * Math.sin(t * 1.6),
  spine: [.02 + .012 * Math.sin(t * 1.6), .02 * Math.sin(t * .37), .012 * Math.sin(t * .5)],
  chest: [.015 * Math.sin(t * 1.6 + .5), 0, 0], head: [.02 * Math.sin(t * .7), .05 * Math.sin(t * .31), .02 * Math.sin(t * .43)],
  shL: [.05, 0, .09 + .01 * Math.sin(t * 1.6)], shR: [.05, 0, .09 + .01 * Math.sin(t * 1.6)], elL: [.28], elR: [.28],
});
// đi bộ: ph = pha bước (1 = một chu kỳ 2 bước); amt = biên độ (0..1.4)
export function walk(ph, amt = 1) {
  const s = Math.sin(ph * TAU), c = Math.cos(ph * TAU), a = amt;
  const leg = x => Math.sin(x * TAU);
  const knee = x => Math.max(0, Math.sin(x * TAU + 1.2)) * .9 + .08;
  return {
    rootY: -.02 * a + .028 * a * Math.abs(c),
    hips: [0, .12 * a * s, .04 * a * c], spine: [.06 * a, -.16 * a * s, 0], chest: [.02, -.06 * a * s, 0], head: [-.03, .08 * a * s, 0],
    hpL: [.42 * a * leg(ph), 0, .02], hpR: [.42 * a * leg(ph + .5), 0, .02],
    knL: [knee(ph) * a], knR: [knee(ph + .5) * a],
    anL: [-.15 * a * leg(ph + .1)], anR: [-.15 * a * leg(ph + .6)],
    shL: [-.38 * a * s + .05, 0, .1], shR: [.38 * a * s + .05, 0, .1], elL: [.3 + .2 * a * Math.max(0, -s)], elR: [.3 + .2 * a * Math.max(0, s)],
  };
}
export const run = (ph, amt = 1) => {
  const w = walk(ph, 1.45 * amt);
  return { ...w, spine: [.22 * amt, w.spine[1], 0], elL: [1.4], elR: [1.4], shL: [w.shL[0] * 1.6, 0, .15], shR: [w.shR[0] * 1.6, 0, .15], rootY: w.rootY + .03 * amt };
};
export const lookUp = (a = 1) => ({ neck: [-.25 * a, 0, 0], head: [-.38 * a, 0, 0], chest: [-.08 * a, 0, 0], spine: [-.04 * a, 0, 0] });
export const lookAtYaw = (yaw, pitch = 0) => ({ neck: [pitch * .4, yaw * .4, 0], head: [pitch * .6, yaw * .6, 0], chest: [0, yaw * .2, 0] });
// quét sân bằng chổi: hai tay cầm cán bên phải, kéo qua lại
export function sweep(t, amt = 1) {
  const s = Math.sin(t * 3.4) * amt;
  return {
    spine: [.32, -.25 + .22 * s, 0], chest: [.12, -.1 + .1 * s, 0], head: [-.25, .15 - .1 * s, 0], neck: [-.1, 0, 0],
    hips: [0, .1 * s, 0], hpL: [.15, 0, .08], hpR: [-.05, 0, .06], knL: [.25], knR: [.15], rootY: -.025,
    shL: [.75 + .2 * s, .2, -.25], elL: [.9], shR: [.55 - .25 * s, -.1, .05], elR: [.7 - .2 * s], wrL: [0, 0, 0], wrR: [.2, 0, 0],
  };
}
// van nài/chắp tay
export const plead = (a = 1) => ({
  spine: [.1 * a, 0, 0], chest: [-.05 * a, 0, 0], head: [-.25 * a, 0, .1 * a], neck: [-.15 * a, 0, 0],
  shL: [.75 * a, .55 * a, -.18 * a], shR: [.75 * a, .55 * a, -.18 * a], elL: [1.55 * a], elR: [1.55 * a], wrL: [.2, 0, 0], wrR: [.2, 0, 0],
});
export const wave = (t, side = 'R', a = 1) => ({ ['sh' + side]: [.4 * a, 0, 2.5 * a], ['el' + side]: [.5 + .35 * Math.sin(t * 9) * a], head: [0, 0, .08 * a] });
export const cheer = (t, a = 1) => ({ shL: [.3 * a, 0, 2.6 * a], shR: [.3 * a, 0, 2.6 * a], elL: [.3 + .15 * Math.sin(t * 8)], elR: [.3 + .15 * Math.sin(t * 8 + 1)], head: [-.2 * a, 0, 0], rootY: .03 * a * Math.abs(Math.sin(t * 6)) });
export const point = (a = 1, side = 'R') => ({ ['sh' + side]: [1.45 * a, 0, .2 * a], ['el' + side]: [.08], head: [-.1 * a, 0, 0] });
export const surprised = (a = 1) => ({ spine: [-.12 * a, 0, 0], head: [-.15 * a, 0, 0], shL: [.5 * a, 0, .5 * a], shR: [.5 * a, 0, .5 * a], elL: [1.2 * a], elR: [1.2 * a], rootY: .01 * a });
export const slump = (a = 1) => ({ spine: [.25 * a, 0, 0], chest: [.15 * a, 0, 0], head: [.25 * a, 0, 0], shL: [.12, 0, .04], shR: [.12, 0, .04], elL: [.1], elR: [.1], rootY: -.02 * a });
export const bow = (a = 1) => ({ spine: [.5 * a, 0, 0], chest: [.2 * a, 0, 0], head: [.2 * a, 0, 0], shL: [.3 * a, .3, -.1], shR: [.3 * a, .3, -.1], elL: [1.2 * a], elR: [1.2 * a] });
// ngồi cưỡi (trên lưng chim/ngựa): đùi dang, gối gập, tay ôm phía trước
export const ride = (t, a = 1) => ({
  rootY: 0, spine: [.28 * a + .03 * Math.sin(t * 3), 0, 0], chest: [.05, 0, 0], head: [-.35 * a, 0, 0],
  hpL: [1.25 * a, 0, .42 * a], hpR: [1.25 * a, 0, .42 * a], knL: [1.35 * a], knR: [1.35 * a], anL: [-.3], anR: [-.3],
  shL: [.95 * a, .2, .25], shR: [.95 * a, .2, .25], elL: [.85 * a], elR: [.85 * a],
});
// nhảy: ph 0..1 (0 = chuẩn bị nhún, .3 = bật, 1 = tiếp đất)
export const jump = ph => {
  const crouch = ph < .3 ? Math.sin(ph / .3 * Math.PI) : ph > .85 ? Math.sin((ph - .85) / .15 * Math.PI) : 0;
  const air = ph > .3 && ph < .85 ? Math.sin((ph - .3) / .55 * Math.PI) : 0;
  return { rootY: -.12 * crouch + .45 * air, hpL: [.6 * crouch + .3 * air, 0, .05], hpR: [.6 * crouch + .3 * air, 0, .05], knL: [1.1 * crouch + .5 * air], knR: [1.1 * crouch + .5 * air],
    spine: [.25 * crouch - .1 * air, 0, 0], shL: [-.4 * crouch + 2.2 * air, 0, .3], shR: [-.4 * crouch + 2.2 * air, 0, .3], elL: [.3], elR: [.3] };
};

// chớp mắt tự nhiên, có seed (khoảng 3–5 s một lần, 0.15 s)
export function blinkAt(t, seed = 1) {
  const period = 3.7 + (seed % 7) * .2, ph = ((t + seed * 1.37) % period) / period;
  const x = ph * period; return x < .15 ? Math.sin(x / .15 * Math.PI) : 0;
}
// khẩu hình từ đường bao âm lượng (lipsync.json: {fps, env:[0..1]}) — t tính theo thời gian phim
export function talkFromEnv(lip, t, t0 = 0) {
  if (!lip) return 0; const i = Math.floor((t - t0) * lip.fps); if (i < 0 || i >= lip.env.length) return 0;
  return clamp(lip.env[i] * 1.25);
}
