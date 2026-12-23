// I01 · Núi tuyết: sống núi nhọn phủ tuyết, vách đá đen lộ, linh sam trĩu tuyết, tuyết rơi. height(x,z) trống ở giữa (bãi diễn bán kính ~7 m).
import { canh, dat, no, song, ss, trong, da, matDa, rungCay, rai, roi } from '../../core/canh.js';
export const h = (x, z) => { const r = Math.hypot(x, z), a = ss(9, 95, r) * (.35 + .65 * ss(30, -60, z)); return a * (song(x, z, .0105, 5) * 88 - 14) + ss(7, 22, r) * (no(x, z, .09) - .5) * 4 + .28 * no(x, z, .35, 2) + .05 * Math.sin(x * 1.1 + 3 * no(x, z, .2)); };
export const asset = canh('I01', 'Núi tuyết', (S, T) => {
  T.add(dat(S, h, { L: (x, y, z, n) => .26 + .1 * no(x, z, .05), det: 'stone', ds: .16, da: .6, bump: .2, phu: { L: .93, a: .56, b: .74, n: .34 } }));
  const D = rai(46, (a, b, c) => { const x = (a - .5) * 90, z = 8 - b * 75, y = h(x, z), r = Math.hypot(x, z); return r > 10 && y < 26 && Math.abs(h(x + 1, z) - y) < .9 && [x, y - .2, z, .75 + .75 * c, a * 9]; }); T.add(rungCay(S, 'linhsam', D, { go: .16, la: .62, gio: .5 }));
  for (let i = 0; i < 3; i++) T.add(trong(da(i + 1), matDa(S, .3, { tuyet: .93 }), rai(9, (a, b, c) => { const x = (a - .5) * 46, z = 9 - b * 40, r = Math.hypot(x, z); return r > 6 && [x, h(x, z) + .1, z, .5 + 1.7 * c * c, a * 9, b * .4]; }, i + 3)));
  T.add(roi(S, { n: 1100, hop: [34, 15, 34], tam: [0, 6, 2], v: [1.1, -1.3, .3], co: 26 })); return { h };
}, { mood: 'ngay', moodO: { zen: .2, hor: .62, kI: 3, hI: .7, key: [.75, .55, .35], post: { fog: .012, fogTop: 3, fogL: .72, fogH: 7, shaft: .12, hal: .2 } }, bong: 34, views: [{ pos: [9, 2.4, 15], target: [-6, 9, -30], fov: 48, nhan: 'toàn cảnh' }, { pos: [-3, 1.5, 7], target: [6, 4.5, -20], fov: 42, nhan: 'tầm người' }, { pos: [-46, 40, 38], target: [4, 14, -26], fov: 42, nhan: 'trên cao', bong: 60 }] });
