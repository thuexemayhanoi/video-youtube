// Photorealistic CGI — vật liệu PBR (texture CC0 Poly Haven), chiếu sáng HDRI + nắng vật lý, ACES, DOF, grain điện ảnh.
export default {
  id: 'photoreal', name: 'Photorealistic CGI', vi: 'CGI chân thực',
  shading: 'pbr', detail: 1.2,
  palette: { sat: .9, light: 0, mixWhite: 0 },
  renderer: { toneMapping: 'ACES', exposure: .95, shadow: 'pcfsoft', shadowMap: 4096, shadowRadius: 3 },
  light: { sun: 4.2, hemi: .35, fill: .45, rim: 1.4, env: .85, practical: 1 },
  sky: 'hdri', hdri: 'kloofendal_48d_partly_cloudy_puresky', envHdri: 'kloofendal_48d_partly_cloudy_puresky', clouds: 'none', fog: .9,
  outline: null,
  anim: { step: 0, boil: 0 },
  post: { dof: 1.15, taps: 40, bloom: [.16, .4, 1.4], ao: false,
          grade: { sat: .96, contrast: .1, warm: .2, vignette: .3, lift: [.004, .006, .012], ca: .0012 }, grain: 3 },
  type: { title: 'CormorantGaramond', titleWeight: 700, titleCase: 'upper', titleSpacing: '.22em', sub: 'BeVietnamPro', subWeight: 600, subColor: '#f4efe6', subShadow: '0 2px 12px rgba(0,0,0,.8)' },
  music: { pluck: 'tranh', lead: 'flute', pad: 'strings', perc: 'drum', bright: .4 },
  notes: 'MeshPhysicalMaterial + texture màu/pháp tuyến/độ nhám (CC0), môi trường HDRI, bóng 4096, ACES, quang sai màu rất nhẹ, grain thêm ở ffmpeg. Nhân vật vẫn tạo hình cách điệu (như phim CGI chiếu rạp); môi trường hướng chân thực. Cầu nối Blender Cycles cho ảnh poster/thumbnail.'
};
