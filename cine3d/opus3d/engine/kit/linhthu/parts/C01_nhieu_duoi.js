// C01 · Nhiều đuôi (1–9)
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeNguoi } from '../people/nguoi.js';
import { makeTail } from '../core/tail.js';
// Nhiều đuôi (1–9) xòe quạt sau hông; p.duoi = { mo: 0..1, nang } điều khiển từ động tác
export function nhieuDuoi(S, h, o = {}) { const n = o.n || 9, at = tim(h, 'duoi'), T = []; for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) * 2 - 1 : 0; T.push([k, i, makeTail(S, { kind: o.kind || (h.spec?.kind === 'cao' ? 'cao' : 'xoe'), L: o.L ?? LL(h), Lt: o.Lt, det: o.det, parent: at, sc: (o.sc || 1.1) * (1 - .12 * k * k), fat: o.fat, seed: i * 1.37, rim: o.rim ?? 1.5, tone: o.tone })]); }
  h.ticks.push((t, p) => { const d = p?.duoi || {}, mo = d.mo ?? (p?.tail?.ground ? .8 : 1); for (const [k, i, c] of T) c.set(t, { wag: d.wag ?? .13, sp: d.sp ?? 1.3, yaw: k * (o.xoe ?? 1.25) * (d.lan == null ? mo : ss((i + .3) / (n + 1) - .1, (i + 1) / (n + 1) + .08, d.lan)), lift: (o.nang ?? 1.15) * (1 - k * k * .35) + (i % 2 ? .16 : -.05) + (d.nang || 0) + (p?.tail?.ground ? -.1 : 0), curl: o.curl ?? .9 }); }); return T; }
export const asset = { id: 'C01', ten: 'Nhiều đuôi (1–9)', build: S => dan(S, [S => { const h = makeQuad(S, { loai: 'cao', L: .85, tail: null }); nhieuDuoi(S, h, { n: 9 }); return h; }, S => { const h = makeQuad(S, { loai: 'bao', tail: null }); nhieuDuoi(S, h, { n: 5, kind: 'day', sc: 1.2 }); return h; }, S => { const h = makeNguoi(S, { fem: 1, do: 'hannu', toc: 'xoa' }); nhieuDuoi(S, h, { n: 3, L: .8, sc: .8 }); return h; }], ['dung', 'di', 'ngoi'], 1.7) };
