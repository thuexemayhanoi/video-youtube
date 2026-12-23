// Linh Thú: đổ bóng mềm chuẩn vật lý rút gọn (MeshStandard, không lớp phủ) cho phim đen trắng; dùng kèm core/postbw.js.
export default {
  id: 'linhthu', name: 'Linh Thú B&W', vi: 'Linh Thú đen trắng', shading: 'soft', detail: .72, palette: { sat: 1, light: 0, mixWhite: 0 }, fabMap: 1,
  renderer: { toneMapping: 'none', exposure: 1, shadow: 'pcf', shadowMap: 1024, shadowRadius: 2 }, light: { sun: 1, hemi: 1, fill: 1, rim: 1, env: 0, practical: 1 }, sky: 'gradient', fog: 1, outline: null, anim: { step: 0, boil: 0 },
  post: { dof: 0, taps: 4, bloom: [0, 0, 1], ao: false, grade: { sat: 1, contrast: 0, warm: 0, vignette: 0, lift: [0, 0, 0], ca: 0 }, grain: 0 },
  type: { title: 'CormorantGaramond', titleWeight: 700, titleCase: 'none', sub: 'BeVietnamPro', subColor: '#f4f4f2', subShadow: '0 2px 12px rgba(0,0,0,.9)' }, music: { pluck: 'tranh', lead: 'flute', pad: 'warm', perc: 'drum', bright: .4 },
};
