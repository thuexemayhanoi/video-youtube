// Cel-shaded 3D — tô bóng 3 bậc kiểu anime/truyện tranh, viền mực đen theo khối (inverted hull), trời phân dải.
export default {
  id: 'cel', name: 'Cel-shaded 3D', vi: 'Tô bóng hoạt họa (cel)',
  shading: 'toon', detail: 1,
  palette: { sat: 1.18, light: .02, mixWhite: 0 },
  renderer: { toneMapping: 'none', exposure: 1.0, shadow: 'basic', shadowMap: 2048, shadowRadius: 1 },
  light: { sun: 2.4, hemi: 1.15, fill: 1.0, rim: 0, env: 0, practical: 1 },
  sky: 'bands', clouds: 'flat', fog: .55,
  outline: { width: .0021, color: '#1c1424' },
  anim: { step: 0, boil: 0 },
  post: { dof: .25, taps: 20, bloom: [.2, .3, 1.25], ao: false,
          grade: { sat: 1.04, contrast: .04, warm: .06, vignette: .12, lift: [0, 0, 0], ca: 0 }, grain: 0 },
  type: { title: 'Bangers', titleWeight: 400, titleCase: 'upper', titleSpacing: '.06em', sub: 'BeVietnamPro', subWeight: 800, subColor: '#ffffff', subStroke: '#1c1424', subShadow: '0 4px 0 #1c1424' },
  music: { pluck: 'tranh', lead: 'flute', pad: 'bright', perc: 'drum', bright: .85 },
  notes: 'MeshToonMaterial với gradient 3 bậc (nearest), viền ngoài bằng vỏ lật mặt (độ dày theo khoảng cách → đều theo pixel), bóng đổ cứng, trời 4 dải màu. Hợp: anime, phiêu lưu thiếu nhi, hài.'
};
