// LUẬT CỜ TƯỚNG — thuần tính toán, không vẽ. Bàn: 10 hàng × 9 cột, hàng 0 = đáy bên Đen, cột 0 = bên trái của người cầm Đỏ.
// Quân: chữ hoa = Đỏ, chữ thường = Đen. K Tướng · A Sĩ · B Tượng · N Mã · R Xe · C Pháo · P Tốt.
export const KHAICUOC = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w';
export const doc = fen => { const [a, w = 'w'] = fen.trim().split(/\s+/); const b = a.split('/').map(r => [...r].flatMap(c => /\d/.test(c) ? Array(+c).fill(null) : [c])); if (b.length !== 10 || b.some(r => r.length !== 9)) throw Error('FEN sai: ' + fen); return { b, di: w === 'b' ? 'b' : 'w' }; };
export const ghi = ({ b, di }) => b.map(r => r.map(c => c || '1').join('').replace(/1+/g, m => m.length)).join('/') + ' ' + di;
const ben = c => c ? (c === c.toUpperCase() ? 'w' : 'b') : null, trong = (r, c) => r >= 0 && r < 10 && c >= 0 && c < 9, cung = (r, c, s) => c >= 3 && c <= 5 && (s === 'w' ? r >= 7 && r <= 9 : r >= 0 && r <= 2);
// nước đi theo cách di chuyển của từng quân (chưa xét hở Tướng)
export function tho(b, r, c) { const q = b[r][c]; if (!q) return []; const s = ben(q), t = q.toUpperCase(), L = [], di = (y, x) => trong(y, x) && ben(b[y][x]) !== s && L.push([y, x]);
  const NG = [[1, 0], [-1, 0], [0, 1], [0, -1]], CH = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  if (t === 'K') for (const [a, d] of NG) cung(r + a, c + d, s) && di(r + a, c + d);
  if (t === 'A') for (const [a, d] of CH) cung(r + a, c + d, s) && di(r + a, c + d);
  if (t === 'B') for (const [a, d] of CH) { const y = r + 2 * a, x = c + 2 * d; if (trong(y, x) && !b[r + a][c + d] && (s === 'w' ? y >= 5 : y <= 4)) di(y, x); }
  if (t === 'N') for (const [a, d] of NG) if (trong(r + a, c + d) && !b[r + a][c + d]) for (const k of [1, -1]) di(r + 2 * a + (a ? 0 : k), c + 2 * d + (d ? 0 : k));
  if (t === 'R' || t === 'C') for (const [a, d] of NG) { let y = r + a, x = c + d; while (trong(y, x) && !b[y][x]) { L.push([y, x]); y += a; x += d; } if (t === 'R') di(y, x); else { y += a; x += d; while (trong(y, x) && !b[y][x]) { y += a; x += d; } if (trong(y, x)) di(y, x); } }
  if (t === 'P') { const f = s === 'w' ? -1 : 1; di(r + f, c); if (s === 'w' ? r <= 4 : r >= 5) { di(r, c - 1); di(r, c + 1); } }
  return L; }
const timTuong = (b, s) => { for (let r = 0; r < 10; r++) for (let c = 3; c < 6; c++) if (b[r][c] === (s === 'w' ? 'K' : 'k')) return [r, c]; return null; };
export function biChieu(b, s) { const k = timTuong(b, s); if (!k) return true; const e = timTuong(b, s === 'w' ? 'b' : 'w'); if (e && e[1] === k[1]) { let n = 0; for (let r = Math.min(k[0], e[0]) + 1; r < Math.max(k[0], e[0]); r++) if (b[r][k[1]]) n++; if (!n) return true; }
  for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) if (b[r][c] && ben(b[r][c]) !== s && tho(b, r, c).some(([y, x]) => y === k[0] && x === k[1])) return true; return false; }
export const di1 = (b, [r, c], [y, x]) => { const n = b.map(z => z.slice()); n[y][x] = n[r][c]; n[r][c] = null; return n; };
export const hopLe = ({ b, di }) => { const L = []; for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) if (ben(b[r][c]) === di) for (const to of tho(b, r, c)) if (!biChieu(di1(b, [r, c], to), di)) L.push([[r, c], to]); return L; };
export const hetCo = th => !hopLe(th).length;   // hết nước đi = thua (chiếu hết hoặc hết nước)
// đọc ký hiệu Việt: "Xe 3 bình 5", "Mã 2 thoái 3", "Xe trước tấn 4", "Tốt 4 bình 5 (ăn Sĩ)"
const TEN = { tuong: 'K', si: 'A', tuongvoi: 'B', ma: 'N', xe: 'R', phao: 'C', tot: 'P' }, bo = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
export function nuoc(th, txt) { const { b, di } = th; let s = txt.normalize('NFC').replace(/^\s*\d+\.\s*/, '').replace(/^(Đỏ|Đen)\s*:\s*/i, '').replace(/\(.*?\)/g, '').trim(); const m = s.match(/^(\S+)\s+(\S+)\s+(\S+)\s+(\d)/); if (!m) throw Error('không hiểu nước: ' + txt);
  const q = /^tượng$/i.test(m[1]) ? 'B' : TEN[bo(m[1])]; if (!q) throw Error('quân lạ: ' + txt); const P = di === 'w' ? q : q.toLowerCase(), cot = n => di === 'w' ? 9 - n : n - 1, f = di === 'w' ? -1 : 1, h = bo(m[3]), n = +m[4];
  let L = []; for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) if (b[r][c] === P) L.push([r, c]); const w = bo(m[2]);
  if (/^\d$/.test(w)) L = L.filter(([, c]) => c === cot(+w)); else { const nh = L.filter(([, c]) => L.filter(z => z[1] === c).length > 1).sort((a, z) => f * (z[0] - a[0])); L = w === 'truoc' ? nh.slice(0, 1) : nh.slice(-1); }
  const C = []; for (const [r, c] of L) { let to; if (h === 'binh') to = [r, cot(n)]; else { const k = h === 'tan' ? f : -f; if (q === 'N') { const x = cot(n), d = Math.abs(x - c); to = [r + k * (d === 1 ? 2 : 1), x]; } else if (q === 'B') to = [r + 2 * k, cot(n)]; else if (q === 'A') to = [r + k, cot(n)]; else to = [r + k * n, c]; } if (tho(b, r, c).some(([y, x]) => y === to[0] && x === to[1]) && !biChieu(di1(b, [r, c], to), di)) C.push([[r, c], to]); }
  if (C.length !== 1) throw Error(`nước không hợp lệ (${C.length} cách hiểu): ${txt} — ${ghi(th)}`); const [a, z] = C[0]; return { tu: a, den: z, q: b[a[0]][a[1]], an: b[z[0]][z[1]], sau: { b: di1(b, a, z), di: di === 'w' ? 'b' : 'w' } }; }
// cả ván: trả về danh sách nước + thế sau mỗi nước; ném lỗi nếu có nước sai luật
export function van(fen, moves) { let th = doc(fen); const L = []; for (const m of moves) { const n = nuoc(th, m); L.push({ ...n, chieu: biChieu(n.sau.b, n.sau.di) }); th = n.sau; } return { dau: doc(fen), L, cuoi: th, het: hetCo(th) }; }
