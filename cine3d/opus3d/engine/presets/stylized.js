// Stylized 3D Cinematic — hoạt hình 3D điện ảnh kiểu phim chiếu rạp: khối tròn mềm, ánh sáng viền, DOF nông, màu ấm.
export default {
  id: 'stylized', name: 'Stylized 3D Cinematic', vi: 'Hoạt hình 3D điện ảnh',
  shading: 'smooth', detail: 1,
  palette: { sat: 1.08, light: 0, mixWhite: 0 },
  renderer: { toneMapping: 'ACES', exposure: 1.05, shadow: 'pcfsoft', shadowMap: 2048, shadowRadius: 4 },
  light: { sun: 3.4, hemi: 1.05, fill: .9, rim: 2.2, env: 0, practical: 1 },
  sky: 'gradient', clouds: 'soft', fog: 1,
  outline: null,
  anim: { step: 0, boil: 0 },
  post: { dof: 1, taps: 36, bloom: [.32, .45, 1.1], ao: false,
          grade: { sat: 1.06, contrast: .14, warm: .22, vignette: .34, lift: [.012, .008, .02], ca: 0 }, grain: 1 },
  type: { title: 'PlayfairDisplay', titleWeight: 800, titleCase: 'none', sub: 'BeVietnamPro', subColor: '#fff8ec', subShadow: '0 3px 14px rgba(20,10,30,.75)' },
  music: { pluck: 'tranh', lead: 'flute', pad: 'warm', perc: 'drum', bright: .5 },
  notes: 'Ánh sáng 3 điểm (nắng chính + fill ấm + rim lạnh/vàng), bóng mềm PCF, DOF vật lý theo tiêu cự, bloom nhẹ quanh nắng. Hợp: cổ tích, phiêu lưu, cảm xúc gia đình.'
};
