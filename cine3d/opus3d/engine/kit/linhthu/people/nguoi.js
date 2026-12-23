// Bọc makeFolk thành chủ thể của bộ linh thú: { root, at, pose, ACT, head? }. dauThu: đầu thú ghép lên cổ (C13).
import { makeFolk } from '../../folk.js';
import { AP, ADULT_FACES, mixFace } from '../../adult.js';
import { makeHead } from '../core/head.js';
import { grp, ss } from '../core/rig.js';
const mg = AP.merge, PI = Math.PI;
export const noiMieng = t => Math.max(0, .35 + .45 * Math.sin(t * 13) + .3 * Math.sin(t * 7.3 + 1));   // khẩu hình giả khi chưa có lời
export const NACT = {
  dung: t => AP.stand(t),
  di: t => AP.walk(t * .85, 1),
  noi: t => mg(AP.stand(t), { shR: [.55 + .15 * Math.sin(t * 2.3), -.1, .22], elR: [1.35 + .2 * Math.sin(t * 2.3 + .6)], wrR: [-.1, -1.1 + .3 * Math.sin(t * 2), 0], curlR: .15, head: [.03 * Math.sin(t * 3), .1 * Math.sin(t * 1.1), .03], f: { open: noiMieng(t) } }),
  vai: t => { const k = ss(.1, .8, t) * (1 - ss(1.7, 2.5, t)); return mg(AP.stand(t), AP.clasp, { spine: [.45 * k, 0, 0], chest: [.25 * k, 0, 0], head: [.25 * k, 0, 0] }); },
  chi: t => mg(AP.stand(t), { ikR: [-.2, .2 + .01 * Math.sin(t * 3), .55], curlR: .7, thumbR: .4, spine: [.05, .15, 0] }),
  danh: t => { const c = t % 1.5, a = ss(0, .35, c), b = ss(.35, .5, c), d = ss(.9, 1.5, c), k = a * (1 - d); return mg(AP.stand(t), { shR: [(2.6 * (a - b) + 1.15 * b) * (1 - d) + .1, 0, .2], elR: [(1.2 * (a - b) + .15 * b) * (1 - d) + .4], shL: [.5 * k, 0, .35 * k], elL: [1.1 * k + .3], curlR: 1, curlL: 1, spine: [.2 * b * (1 - d) - .1 * (a - b), (-.35 * a + .8 * b) * (1 - d), 0], stepR: [-.14 * k, 0, 0], stepL: [.18 * k, 0, 0], rootY: -.04 * k, f: { open: .6 * b * (1 - d), brow: -.6 } }); },
  so: t => mg(AP.stand(t), { ikL: [.12, .12, .22], ikR: [-.12, .16, .22], spine: [-.12, .02 * Math.sin(t * 22), 0], head: [-.05, .02 * Math.sin(t * 26), 0], stepR: [-.12, 0, 0], curlL: .2, curlR: .2, f: { ...ADULT_FACES.stunned } }),
  gam: t => { const k = ss(0, .3, t) * (1 - ss(1.8, 2.4, t)); return mg(AP.stand(t), { shL: [.6 * k, 0, .15 + 1.1 * k], shR: [.6 * k, 0, .15 + 1.1 * k], elL: [.5 + .7 * k], elR: [.5 + .7 * k], curlL: .75, curlR: .75, spine: [-.15 * k, 0, 0], head: [-.3 * k, .03 * Math.sin(t * 20) * k, 0], rootY: -.03 * k, f: { open: k, brow: -.8 * k } }); },
  ngoi: t => mg(AP.seatRest, { head: [.03 * Math.sin(t * .6), .12 * Math.sin(t * .5), 0] }),
};
export function makeNguoi(S, sp = {}) {
  const a = makeFolk(S, sp), J = a.J, root = a.root; let head = null; if (sp.dauThu) { const d = sp.dauThu; for (const c of [...a.H.children]) c.visible = false; const h = grp({ parent: J.head, p: d.p || [0, .1, .02] }); head = makeHead(S, { ...d }); head.g.scale.setScalar(d.s2 || .92); h.add(head.g); a.dau = h; h.rotation.set(...(d.r || [d.kind === 'ngua' ? .42 : .15, 0, 0])); }
  if (a.legJ && (sp.anDui ?? ['tuong', 'thienbinh', 'hannam', 'hannu', 'kimono', 'hakama', 'batunam', 'batunu', 'aotoi'].includes(sp.do))) for (const l of Object.values(a.legJ)) for (const c of l.a.children) if (c.isMesh) c.visible = false;   // áo dài phủ kín: giấu đùi để gối gập không chọc qua vạt
  const neo = { tayL: grp({ parent: J.handL, p: [0, -.075, .02] }), tayR: grp({ parent: J.handR, p: [0, -.075, .02] }), lung: grp({ parent: J.chest, p: [0, .08, -.15] }), nguc: grp({ parent: J.chest, p: [0, .05, .15] }), vaiL: grp({ parent: J.chest, p: [.1, .14, -.1] }), vaiR: grp({ parent: J.chest, p: [-.1, .14, -.1] }), duoi: grp({ parent: J.hips, p: [0, 0, -.13] }), eo: grp({ parent: J.spine }), co: grp({ parent: J.neck }), dau: grp({ parent: J.head }), H: a.H }; if (head) for (const k in head.at) neo[k] = grp({ parent: head.g, p: head.at[k] }); else Object.assign(neo, { tran: grp({ parent: a.H, p: [0, .055, .092] }), chop: grp({ parent: a.H, p: [0, .11, 0] }), sung: grp({ parent: a.H, p: [.045, .08, .05] }), cam: grp({ parent: a.H, p: [0, -.105, .06] }) });
  const ACT = { ...NACT, ...(sp.dongtac || {}) }, ticks = []; if (sp.seated) for (const k of ['dung', 'noi']) { const f = NACT[k]; ACT[k] = t => mg(AP.seatRest, k === 'noi' ? (({ shR, elR, wrR, curlR, head, f: g }) => ({ shR, elR, wrR, curlR, head, f: g }))(f(t)) : {}); }
  function pose(act, t = 0, o2 = {}) { let p = typeof act === 'string' ? (ACT[act] || ACT.dung)(t, o2) : act; p = { ...p, ...(o2.add || {}) }; a.pose(p); { const q = Math.max(Math.abs(p.stepL?.[0] || 0), Math.abs(p.stepR?.[0] || 0)) + Math.max(p.stepL?.[1] || 0, p.stepR?.[1] || 0) * .8 + Math.max(0, -(p.rootY || 0)) * .9; J.skirt.scale.set(1 + q * .35, 1, 1 + q * (sp.xoeVay ?? 3.4)); } const bl = Math.max(0, 1 - Math.abs(((t * .29 + (sp.seed || 0)) % 1) * 3.4 - .12) / .09), f = { ...ADULT_FACES[sp.net || 'neutral'], blink: bl, ...(p.f || {}), ...(o2.f || {}) }; a.face(f); a.sway(t); if (head) head.pose({ talk: f.talk ?? f.open ?? 0, blink: f.blink, lookX: f.lookX, lookY: f.lookY }); for (const g of ticks) g(t, p); return p; }
  pose('dung', 0); return { root, folk: a, J, H: a.H, head, neo, at: k => neo[k], pose, ACT, actions: Object.keys(ACT), ticks, spec: sp, hold: a.hold };
}
