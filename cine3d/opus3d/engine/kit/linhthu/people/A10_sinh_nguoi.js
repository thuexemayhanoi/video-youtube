// A10 · Bộ sinh nhân vật cổ trang: hạt giống → mặt (sọ, hàm, cằm, gò má, mắt, mày, mũi), dáng, tuổi, tóc, râu, áo, sắc độ. Cùng hạt luôn ra cùng người.
//   sinhNguoi(seed, { gioi: 'nam'|'nu', tuoi: 'tre'|'thanh'|'trung'|'gia', trangPhuc: 'F07', ...ghi đè }) → thông số cho makeNguoi · netVai(sp) → nét để ghi vào sổ vai (A07)
import { MAT } from '../../folk.js';
import { makeNguoi } from './nguoi.js';
import { dan } from '../core/lt.js';
const rng = s => { let a = (s * 2654435761) >>> 0 || 7; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const xam = L => '#' + Math.round(Math.max(0, Math.min(1, L)) * 255).toString(16).padStart(2, '0').repeat(3);
export function sinhNguoi(seed, o = {}) {
  const r = rng(seed), pick = a => a[Math.floor(r() * a.length)], gioi = o.gioi || (r() < .5 ? 'nam' : 'nu'), nu = gioi === 'nu', tuoi = o.tuoi || pick(['thanh', 'thanh', 'trung', 'trung', 'gia']), tre = tuoi === 'tre', gia = tuoi === 'gia';
  const goc = MAT[tre ? 'tretho' : nu ? pick(['traixoan', 'thuong', 'tron']) : pick(['thuong', 'vuong', 'dai', 'tron', 'nhan'])], g = (a, b = a) => 1 + (r() - .5) * 2 * (r() < .5 ? a : b), mat = { ...goc, w: goc.w * g(.05), h: goc.h * g(.05), d: goc.d * g(.03), jaw: goc.jaw * g(.3), chin: goc.chin + (r() - .5) * .006, ck: goc.ck + (r() - .5) * .006, eye: goc.eye * g(.12), may: goc.may * g(.3), wr: gia ? 1 : goc.wr };
  const dang = tre ? 'thieunien' : gia ? pick(['cong', 'gay', 'cong']) : pick(nu ? ['vua', 'gay', 'vua'] : ['vua', 'gay', 'beo', 'lucluong', 'vua']), L = .12 + r() * .78, L2 = L > .5 ? L - .35 - r() * .15 : L + .35 + r() * .15;
  return { seed, fem: nu ? 1 : 0, kid: tre ? 1 : undefined, mat, dang, h: (tre ? .68 : nu ? .95 : 1) * g(.05), toc: tre ? (nu ? 'duoingua' : 'traidao') : nu ? pick(['bui', 'buigay', 'xoa']) : pick(['bui', 'bui', 'xoa']), rau: nu || tre ? undefined : gia ? pick(['bac', 'dai']) : pick([undefined, 'ria', undefined]), do: pick(nu ? ['hannu', 'aodai'] : ['hannam', 'nongau', 'hannam']), c: { ao: xam(L), ao2: xam(L2), quan: xam(L2 * .8), toc: gia ? xam(.82) : xam(.05 + r() * .06) }, L, ...o };
}
export const netVai = sp => ({ dang: sp.dang, mat: [sp.mat?.w, sp.mat?.h, sp.mat?.jaw].map(v => typeof v === 'number' ? v.toFixed(2) : '').join('/'), toc: sp.toc, mu: sp.mu || '', do: sp.trangPhuc || sp.do, ao: +(sp.L ?? .5).toFixed(2), rau: sp.rau || '' });
export const asset = { id: 'A10', ten: 'Bộ sinh nhân vật cổ trang', build: S => dan(S, [101, 7, 23, 42, 58, 64, 77, 88, 93, 110].map((s, i) => S => makeNguoi(S, sinhNguoi(s, i === 1 ? { tuoi: 'tre' } : i > 7 ? { tuoi: 'gia' } : {}))), ['dung', 'noi', 'di', 'chi'], .85, { quay: .15, ho: { el: .16 } }) };
