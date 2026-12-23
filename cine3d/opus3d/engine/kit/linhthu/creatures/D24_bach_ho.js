// D24 · Bạch Hổ: hổ trắng lớn, vằn sẫm, trấn phương Tây
import { con, ss } from './con.js'; import { HV } from '../core/lap.js';
export const asset = con('D24', 'Bạch Hổ', { than: 'quad', loai: 'ho', L: .94, bung: 0, cell: .018, tone: HV.van({ L: .95, L2: .05, day: 10, rong: .05 }), toneHead: (x, y, z) => Math.sin(Math.abs(x) * 60 + y * 38) > .72 && y > .03 && z < .1 ? .06 : .95, tailTone: (u, a) => Math.sin(u * 46) > .35 || u > .93 ? .06 : .94, scale: 1.5, gan: [['bom', { kieu: 'su', L: .9, dai: .12, n: 110, w: .02, r: .1 }], ['mongVuot', { l: .095 }]],
  dongtac: ({ ACT }) => ({ gamnui: t => ACT.gam(t), tuannui: t => ACT.di(t, { v: .85 }), vomoi: t => ACT.vo(t), namda: t => ACT.nam(t), rinh2: t => ACT.rinh(t), ngaonhin: t => ACT.ngoai(t) }) },
  { anims: [{ act: 'gamnui', t: 1 }, { act: 'tuannui', t: .3 }, { act: 'vomoi', t: .74 }, { act: 'namda', t: 1 }], still: 'dung' });
