// Claymation 3D — đất nặn stop-motion: khối lồi lõm nặn tay, vân vân tay, chuyển động 12 hình/giây, rung "boil", DOF tiểu cảnh.
export default {
  id: 'clay', name: 'Claymation 3D', vi: 'Đất nặn stop-motion',
  shading: 'clay', detail: 1.15,
  palette: { sat: 1.0, light: 0, mixWhite: .02 },
  renderer: { toneMapping: 'ACES', exposure: .95, shadow: 'pcfsoft', shadowMap: 2048, shadowRadius: 6 },
  light: { sun: 3.0, hemi: .95, fill: 1.0, rim: 1.0, env: 0, practical: 1.2 },
  sky: 'painted', clouds: 'lumpy', fog: .8,
  outline: null,
  anim: { step: 12, boil: 1 },
  post: { dof: 1.6, taps: 36, bloom: [.2, .45, 1.15], ao: false,
          grade: { sat: 1.12, contrast: .18, warm: .28, vignette: .38, lift: [.02, .012, .0], ca: 0, flicker: .012 }, grain: 1 },
  type: { title: 'Baloo2', titleWeight: 800, titleCase: 'none', sub: 'Baloo2', subWeight: 700, subColor: '#fff6e0', subShadow: '0 3px 0 rgba(90,50,20,.85)' },
  music: { pluck: 'marimba', lead: 'whistle', pad: 'reed', perc: 'wood', bright: .6 },
  notes: 'Hình học dày đỉnh + dịch đỉnh theo nhiễu (nặn tay), bump vân tay trong shader, sheen như sáp; nhân vật/đạo cụ khóa 12 hình/giây và mỗi hình lệch nhẹ (boil); máy quay vẫn mượt; DOF mạnh như quay tiểu cảnh. Hợp: hài gia đình, thiếu nhi, quảng cáo ấm áp.'
};
