// D13 · Ứng Long: rồng có đôi cánh lông lớn, bay tới đâu mưa tới đó (p.mua)
import { con, ss } from './con.js'; import { hat } from '../core/lua.js';
const vo = (t, v = 3.4) => ({ gap: 0, vo: Math.sin(t * v) * .75 });
export const asset = con('D13', 'Ứng Long', { than: 'long', loai: 'rong', L: .5, len: 8, n: 116, r: .28, uc: [.17, .55], sungO: { kieu: 1 }, bom: .7, gan: [['canh', { span: 4.6, L: .72 }]],
  sau: (S, h) => { const m = hat(S, 420, (i, a, b, t) => [(b - .5) * 9, 6.5 - ((a * 6.5 + t * 11) % 6.5), ((i * .618) % 1 - .5) * 8, .006], { L: .8, dai: 40 }); h.root.add(m.mesh); h.ticks.push((t, p) => m.set(t, p?.mua || 0)); },
  dongtac: ({ ACT }) => ({ bay: t => ({ ...ACT.bay(t, { y: 3.2 }), canh: vo(t) }), goimua: t => ({ ...ACT.ngoc(t), hd: [-.35, 0, 0], canh: { gap: 0, vo: .5 + Math.sin(t * 2) * .1 }, f: { talk: ss(0, .5, t) * .8 }, mua: 1 }), sai: t => ({ ...ACT.luon(t), canh: { gap: 0, vo: .1 + Math.sin(t) * .06 } }), dau: t => ({ ...ACT.ngoc(t), canh: { gap: .8, vo: .2 } }), cuonngu: t => ({ ...ACT.ngu(t), canh: { gap: .85 } }) }) },
  { anims: [{ act: 'bay', t: .4, az: 1.1, el: .3 }, { act: 'goimua', t: 1 }, { act: 'sai', t: 1 }, { act: 'cuonngu', t: 1 }], views: [{ act: 'goimua', t: 1, az: .6, el: .1 }, { act: 'sai', t: .5, az: .35, el: .2 }, { act: 'dau', az: 2.6, el: .2 }], inkView: { act: 'goimua', t: 1, az: .4 } });
