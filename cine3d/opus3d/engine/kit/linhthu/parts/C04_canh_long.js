// C04 · Đôi cánh lông
import * as THREE from 'three';
import { V, grp, ss, qe } from '../core/rig.js';
import { mat, gray, TIME } from '../core/detail.js';
import { makeChain, bendCurve, tufts, spline } from '../core/chain.js';
import { cd, LL, dinh, tim, cap, xuong } from '../core/gan.js';
import { dan } from '../core/lt.js';
import { makeQuad } from '../body/B2_thu_bon_chan.js';
import { makeNguoi } from '../people/nguoi.js';
import { makeWing } from '../core/wing.js';
import { AP } from '../../adult.js';
// Đôi cánh lông (doi: 1 hoặc 2 cặp, kind 'da' cho cánh màng); p.canh = { vo −1..1, gap 0..1 }. dtCanh: động tác bay/xoe thêm cho thú bốn chân
export function canh(S, h, o = {}) { const W = [], nd = o.doi || 1, sp = o.span || 1.5; for (let d = 0; d < nd; d++) for (const x of [1, -1]) { const w = makeWing(S, { span: sp * (d ? .8 : 1), L: o.L ?? LL(h, 1.15), side: x, kind: o.kind, tone: o.tone, matO: o.matO, day: o.day }); const g = grp({ parent: tim(h, x > 0 ? 'vaiL' : 'vaiR', 'lung'), p: [(o.dx || 0) * x, (o.dy || 0) - d * (o.cachY ?? .02), (o.dz || 0) - d * (o.cach ?? .34)] }); g.add(w.g); W.push([d, w]); }
  h.ticks.push((t, p) => { const c = p?.canh || o.nghi || { gap: 1 }; for (const [d, w] of W) w.set({ ...c, vo: (c.vo || 0) * (d ? .85 : 1), gap: c.gap || 0, nga: (c.nga || 0) + (d ? .3 : -.05) }); }); return W; }
export const dtCanh = ({ ACT, H = 1 }) => ({ bay: (t, q = {}) => { const v = Math.sin(t * 6.2), P = {}; for (const k of ['TL', 'TR']) P[k] = [0, .3 * H, .22 * H, -.9, 1]; for (const k of ['SL', 'SR']) P[k] = [0, .22 * H, -.3 * H, .9, .6]; return { y: (q.y ?? .75) - v * .07, pitch: -.1, P, nk: [.12, 0], hd: [-.05, Math.sin(t * .6) * .1, 0], tail: { wag: .2, sp: 3, lift: .3, str: 1 }, canh: { vo: v * .9, gap: Math.max(0, -Math.cos(t * 6.2)) * .15 } }; }, xoe: t => { const k = ss(0, .6, t) * (1 - ss(2.6, 3.2, t)); return { ...ACT.dung(t), nk: [-.12 * k, 0], canh: { gap: 1 - k, vo: .5 * k + Math.sin(t * 8) * .08 * k }, f: { talk: .7 * k } }; } });
export const dtCanhNguoi = AP => ({ bay: t => { const v = Math.sin(t * 5.5); return AP.merge(AP.stand(t), { rootY: .55 - v * .05, shL: [.1, 0, .5], shR: [.1, 0, .5], spine: [.12, 0, 0], canh: { vo: v * .8, gap: 0 } }); }, xoe: t => { const k = ss(0, .6, t); return AP.merge(AP.stand(t), { shL: [.2, 0, .3 + .5 * k], shR: [.2, 0, .3 + .5 * k], canh: { gap: 1 - k, vo: .45 * k + .05 * Math.sin(t * 2) } }); } });
export const asset = { id: 'C04', ten: 'Đôi cánh lông', build: S => dan(S, [S => { const h = makeQuad(S, { loai: 'ho', L: .75, dongtac: dtCanh }); canh(S, h, { span: 1.7 }); return h; }, S => { const h = makeNguoi(S, { do: 'tuong', dang: 'lucluong', dongtac: dtCanhNguoi(AP) }); canh(S, h, { span: 1.5, L: .8 }); return h; }, S => { const h = makeQuad(S, { loai: 'ngua', dongtac: dtCanh }); canh(S, h, { span: 1.8, L: .95 }); return h; }], ['xoe', 'bay', 'di'], 2.6, { times: 1, ho: { act: 'xoe', t: 1.2 } }) };
