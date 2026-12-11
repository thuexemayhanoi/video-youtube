// Cinematic Low-poly 3D — khối đa giác phẳng, mặt cắt rõ, bảng màu pastel, sương xa, nhưng máy quay điện ảnh có phối cảnh.
export default {
  id: 'lowpoly', name: 'Cinematic Low-poly 3D', vi: 'Đa giác thấp điện ảnh',
  shading: 'flat', detail: .34,
  palette: { sat: .92, light: .03, mixWhite: .1 },
  renderer: { toneMapping: 'Neutral', exposure: 1.0, shadow: 'pcfsoft', shadowMap: 2048, shadowRadius: 2 },
  light: { sun: 3.0, hemi: 1.35, fill: .6, rim: 1.2, env: 0, practical: 1 },
  sky: 'gradient', clouds: 'faceted', fog: 1.35,
  outline: null,
  anim: { step: 0, boil: 0 },
  post: { dof: .55, taps: 28, bloom: [.22, .4, 1.2], ao: false,
          grade: { sat: 1.0, contrast: .06, warm: .12, vignette: .22, lift: [.03, .025, .045], ca: 0 }, grain: 0 },
  type: { title: 'Quicksand', titleWeight: 700, titleCase: 'upper', titleSpacing: '.28em', sub: 'Quicksand', subWeight: 600, subColor: '#ffffff', subShadow: '0 2px 10px rgba(30,40,90,.6)' },
  music: { pluck: 'kalimba', lead: 'flute', pad: 'glass', perc: 'wood', bright: .7 },
  notes: 'Không texture, flatShading, hình học giảm đỉnh và nhiễu đỉnh có seed; màu pastel ít sắc độ, sương dày tạo chiều sâu. Hợp: thế giới giả tưởng, du hành, nội dung thư giãn.'
};
