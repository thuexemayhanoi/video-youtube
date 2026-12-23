// Lớp "grade điện ảnh" phủ lên bất kỳ preset nào: ?grade=<id>. Thông số tự soạn, gợi cảm hứng từ các phong cách 3D của OPUSCAR 98
// (số trong ngoặc = mục OPUSCAR 98 tương ứng; xem prompt gốc: python3 tools/opuscar98.py show <số>). Chỉ là màu/hạt/viền tối — không tái tạo cảnh phim gốc.
export const GRADES = {
  'silver-bw':     { o98: [5, 21], bw: 1, bwTint: [1, 1, 1], contrast: .32, sat: 1, warm: 0, vignette: .42, lift: [0, 0, 0], grain: 3, bloom: [.35, .5, .9] },
  'ortho-amber':   { o98: [1], bw: 1, bwTint: [1.08, .98, .82], contrast: .38, sat: 1, warm: 0, vignette: .5, lift: [.01, .006, 0], grain: 4 },
  'technicolor':   { o98: [32, 34], bw: 0, contrast: .2, sat: 1.32, warm: .35, vignette: .25, lift: [.01, 0, .01], grain: 2 },
  'storybook':     { o98: [38], bw: 0, contrast: .1, sat: 1.25, warm: .1, vignette: .18, lift: [.02, .02, .03], grain: 0 },
  'cyan-16mm':     { o98: [44], bw: 0, contrast: .3, sat: .72, warm: -.2, vignette: .4, lift: [0, .02, .03], tint: [.96, 1, 1.04], grain: 6 },
  'sunrise-35mm':  { o98: [49, 58], bw: 0, contrast: .16, sat: 1.05, warm: .45, vignette: .3, lift: [.01, .008, .02], grain: 3 },
  'deakins-dusk':  { o98: [80], bw: 0, contrast: .14, sat: .78, warm: .3, vignette: .35, lift: [.005, .004, .0], grain: 2 },
  'teal-gold':     { o98: [90], bw: 0, contrast: .22, sat: 1.0, warm: .1, vignette: .45, lift: [0, .025, .03], tint: [.92, 1.02, 1.02], grain: 3 },
  'imax-night':    { o98: [96], bw: 0, contrast: .26, sat: .95, warm: .25, vignette: .4, lift: [0, .005, .02], grain: 3 },
};
export function applyGrade(P, id) {
  const g = GRADES[id]; if (!g) return P;
  const pg = P.post.grade;
  Object.assign(pg, { sat: g.sat, contrast: g.contrast, warm: g.warm, vignette: g.vignette, lift: g.lift, bw: g.bw, bwTint: g.bwTint, tint: g.tint });
  if (g.bloom) P.post.bloom = g.bloom;
  P.post.grain = g.grain; P.gradeId = id;
  return P;
}
