#!/usr/bin/env python3
"""Ghi registry PT.json / FX.json / DH.json từ plan_320.json + ghi chú tự kiểm (tác nhân PT/FX/DH).
Chạy: python3 cine3d/kinhdi/registry/_gen_ptfxdh.py [PT] [FX] [DH]"""
import json, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
plan = {a['id']: a for a in json.load(open(os.path.join(ROOT, 'planning/kenh-kinh-di/asset-bible-320/plan_320.json')))['assets']}
LIC = 'MIT (mã của dự án)'

PT_SRC = 'procedural three.js (kinhdi/pt.js + kinhdi/lib/ptkit.js), không logo/huy hiệu thật'
PT = {  # id: (self_check, issues)
 'PT001': ('đã xem preview 2 góc: cabin ô liu, nắp ca-pô, lưới tản nhiệt dọc, thùng bạt vòm có sườn, 6 bánh xích chống trượt; 8 976 tam giác', []),
 'PT002': ('đã xem preview: đầu máy hơi nước (nồi hơi, vòm, đai đồng, ống khói, bánh dẫn + thanh truyền), toa than, toa gỗ cửa sổ sáng, khói + hơi nước động; biến thể opts.variant="au" xanh + gạt trâu; 30 004 tam giác', ['toa than là khối đen trơn, ít chi tiết']),
 'PT003': ('đã xem preview: brigantine thân đen sọc mớn nước, boong ván, 2 cột buồm, 4 buồm vuông + buồm gaff + buồm tam giác, dây chằng; biển động + sương; 23 738 tam giác', []),
 'PT004': ('đã xem preview: tàu tiếp tế hơi nước thân đen đáy đỏ, cabin trắng, ống khói đen viền, xuồng cứu sinh, khói đen bay; 22 922 tam giác', []),
 'PT005': ('đã xem preview: sedan Mỹ 1960s trắng có vây đuôi, viền crôm, cản crôm, đèn tròn đôi; 10 344 tam giác', ['thân hơi vuông khối, ít đường cong']),
 'PT006': ('đã xem preview: coupe/sedan 1970s xanh nhạt mui vinyl xanh đậm, đèn chữ nhật, cản crôm; 6 246 tam giác', []),
 'PT007': ('đã xem preview: máy bay 3 động cơ đuôi chữ T, cánh xuôi, cầu thang sau mở, sơn hãng hư cấu (sọc teal/cam, không logo thật), đèn beacon nhấp nháy; 8 240 tam giác', []),
 'PT008': ('đã xem preview: xe cảnh sát kiểu Nhật trắng/đen, đèn mui đỏ nhấp nháy, biển số trống, không chữ/huy hiệu thật; 6 572 tam giác', []),
 'PT009': ('đã xem preview: xe buýt châu Âu đỏ/kem 1970 (variant "ie" trắng/xanh 2009), cửa sổ dải, cửa gấp; 5 476 tam giác', ['bản 1970 trông hơi hiện đại (thân hộp phẳng)']),
 'PT010': ('đã xem preview: xe ngựa buggy TK19 mui gấp, ghế lái, đèn lồng, 4 bánh nan gỗ, càng + ngựa dáng tiện (lathe) có bước đi; 9 736 tam giác', ['ngựa cách điệu, hơi giống đồ chơi gỗ', 'thùng sau còn khối']),
 'PT011': ('đã xem preview: Ford 1940s thân tròn, chắn bùn rời, bậc lên xuống, lưới tản nhiệt dọc, đèn pha trên chắn bùn, lốp trắng viền; opts.police = cửa trắng + còi đỏ, không huy hiệu; 10 612 tam giác', []),
 'PT012': ('đã xem preview: Fiat nhỏ 1970s màu be, thân tròn, mui vải, khe tản nhiệt sau; 6 852 tam giác', ['chưa thật tròn như nguyên mẫu, hơi khối']),
 'PT013': ('đã xem preview: xe đạp cổ khung thép, bánh 32 nan, yên da, giỏ mây, chắn bùn; 3 992 tam giác', []),
 'PT014': ('đã xem preview: xe kéo nông trại ván gỗ chở đống rơm mịn có sợi, 2 bánh lớn, càng + ngựa; 7 920 tam giác', ['ngựa cách điệu (dùng chung với PT010)']),
 'PT015': ('đã xem preview: xe điện mặt đất New Orleans 1919 xanh/kem/đỏ, mái monitor, cần lấy điện + dây trên cao, giá chuyển hướng, đường ray lát đá; 8 986 tam giác', ['đầu xe hơi trơn']),
}

FX_SRC = 'procedural three.js (kinhdi/fx.js: Points/InstancedMesh/shader GLSL tự viết)'
FX = {  # id: (self_check, issues, origin, reuse_of)
 'FX001': ('đã xem contact sheet 4 mốc: bông tuyết gần/xa bay ngang theo gió, sương gió lùa trôi, rừng thông phủ tuyết; mật độ opts.density', [], 'new', None),
 'FX002': ('đã xem 4 mốc: các mảng sương lớn trôi ngang chậm quanh cột đèn đường; opts.variant="london" ngả vàng', [], 'new', None),
 'FX003': ('đã xem 4 mốc: hạt phim đổi mỗi khung 24 fps, vệt xước dọc xuất hiện/biến mất, đốm bụi, tối viền; lớp phủ clip-space dùng được mọi cảnh (opts.strength)', [], 'new', None),
 'FX004': ('đã xem 4 mốc: chùm sáng xiên từ cửa sổ, hạt bụi chỉ sáng khi nằm trong nón sáng, lấp lánh + trôi chậm', [], 'new', None),
 'FX005': ('đã xem 4 mốc: dấu giày hiện lần lượt thành vệt đi, rồi bị tuyết rơi phủ mờ dần', ['nền tuyết phẳng, ít gợn'], 'new', None),
 'FX006': ('đã xem 4 mốc: vệt mưa xiên rơi, bắn tóe sát đất, giọt nước + vệt chảy trên kính phía trước camera, đèn đường nhòe xa', [], 'new', None),
 'FX007': ('đã xem 4 mốc: sóng chạy vào bờ, ngọn sóng trắng theo độ dốc, dải bọt ren tiến lùi trên cát, đá ven bờ', [], 'adapted', 'cine3d/engine/sets.js#island (ý tưởng biển dịch đỉnh, viết lại)'),
 'FX008': ('đã xem 4 mốc: hai tia đèn hải đăng quét vòng trong sương, khung cuối đèn tắt đột ngột (opts.offAt)', [], 'adapted', 'cine3d/engine/sets.js#island (biển) + kinhdi/lib/ptkit waterPlane'),
 'FX009': ('đã xem 4 mốc: 4 tấm lửa shader cộng màu chập chờn, tàn lửa bay lên, khói mỏng, đèn điểm cam dao động hắt lên khúc gỗ/lều', [], 'new', None),
 'FX010': ('đã xem 4 mốc: ký hiệu mật mã phát sáng bay lên từ tờ giấy, xoay, rồi xếp thành dòng giải mã có dấu tiếng Việt ("BẢN GIẢI MÃ", đổi bằng opts.text)', [], 'new', None),
 'FX011': ('đã xem 4 mốc: biển neon chớp theo nhịp lỗi, quầng sáng + vệt phản chiếu lật ngược gợn sóng trên đường ướt (opts.text, opts.color)', [], 'new', None),
 'FX012': ('đã xem 4 mốc: 2 đèn xoay đỏ/xanh quét lên hàng cây và tường, bóng đổ chạy theo; opts.colors cho Nhật (đỏ/đỏ); xe là khối tối không huy hiệu', ['thân xe tối giản'], 'new', None),
 'FX013': ('đã xem 4 mốc: tối → lóe trắng (đèn điểm + lớp phủ trắng) → lóa giảm dần, tông xám mờ sau flash', ['cảnh nền tối, máy ảnh khó nhận ra'], 'new', None),
 'FX014': ('đã xem 4 mốc: đèn bão trên bàn, cường độ và vị trí nguồn sáng dao động → độ sáng tường/bóng chai đổi giữa các khung', ['chuyển động bóng tinh tế, cần xem video để thấy rõ'], 'new', None),
 'FX015': ('đã xem 4 mốc: nhân vật minh họa trung tính (ma-nơ-canh, không danh tính) nhìn nghiêng, luồng hơi thở trắng phả ra theo chu kỳ, nền rừng tuyết', ['ma-nơ-canh khối đơn giản (nhân vật thật lấy từ NV)'], 'new', None),
 'FX016': ('SỬA FAIL QA (chữ như font in): chữ phấn vẽ tay trên canvas — từng ký tự lệch góc/chân chữ/cỡ, nét viền thô dày mỏng không đều (3 lượt strokeText jitter), hạt phấn alpha không đều theo vệt xước chéo hướng kéo phấn, lỗ rỗ 20%, bụi mờ dưới nét; mép hiện chữ mềm; 600 hạt bụi rơi có trọng lực + trôi ngang, bung bụi tại các mốc times 0.4/1.5/2.8, bụi đọng thành vệt dưới chân tường; đã xem contact sheet + crop 1920px', ['chữ vẫn dựa trên glyph DejaVu Sans (méo tay), chưa phải nét viết liền'], 'new', None),
 'FX017': ('đã xem 4 mốc: đường chia trượt từ phải vào giữa, nửa phải phủ sepia + hạt, nhãn "SỰ THẬT" / "TRUYỀN THUYẾT" hiện dần (lớp phủ dùng được trên mọi cảnh)', [], 'new', None),
 'FX018': ('đã xem 4 mốc: chuỗi xoắn kép InstancedMesh phát sáng xoay, vòng quét chạy lên, nhãn A-T/G-C/STR/SNP bay quanh', [], 'new', None),
 'FX019': ('đã xem 4 mốc: trời tối → cú chớp với tia sét gấp khúc, mây sáng lên theo khoảng cách, nhá lại rồi tắt dần; đồi đen viền chân trời', [], 'new', None),
 'FX020': ('đã xem 4 mốc: độ sáng giật theo khung 18 fps, vệt xước dọc, đốm sáng, camera rung nhẹ, cuối cùng vết cháy phim lan (lỗ trắng viền cam, mép cháy nâu)', [], 'new', None),
 'FX021': ('đã xem 4 mốc: bóng người đội mũ mặc áo dài bước dọc tường (ma-nơ-canh vô hình chỉ đổ bóng, không lộ chủ thể), tay chân đánh nhịp', [], 'new', None),
 'FX022': ('đã xem 4 mốc: mặt hồ lưới dịch đỉnh gợn sóng, dải trăng lấp lánh thay đổi, trời sao, bờ cây đen', ['mặt nước hơi xám'], 'adapted', 'cine3d/engine/sets.js#skyDome (bầu trời sao)'),
 'FX023': ('đã xem 4 mốc: ảnh cũ sepia cháy từ viền vào tâm (mép nâu, viền lửa cam, tàn bay) để lộ cảnh mới phía sau', [], 'new', None),
 'FX024': ('đã xem 4 mốc: băng giá lan từ khung vào giữa kính, hoa văn tinh thể, cảnh tuyết bên ngoài mờ dần', [], 'new', None),
 'FX025': ('đã xem 4 mốc: bầu trời hoàng hôn cam → tím → đêm sao, mặt trời lặn, đèn cửa sổ bật lần lượt', [], 'adapted', 'cine3d/engine/sets.js#skyDome (gradient + mặt trời + sao)'),
}

DH_SRC = 'vẽ bằng Python PIL (cine3d/kinhdi/graphics/make_dh.py), font DejaVu (Bitstream Vera/DejaVu license)'

def entry(i, cat, src, sc, issues, origin='new', reuse_of=None, ext='js'):
    a = plan[i]
    path = f'cine3d/kinhdi/{cat.lower()}.js#{i}' if cat != 'DH' else f'cine3d/kinhdi/graphics/{i}.png'
    return {'id': i, 'name': a['name'], 'desc': a['desc'], 'path': path, 'preview': f'cine3d/kinhdi/previews/{i}.jpg',
            'source': src, 'license': LIC if cat != 'DH' else 'MIT (mã của dự án); bản đồ: Natural Earth (public domain) nếu có ghi', 'origin': origin, 'reuse_of': reuse_of,
            'videos': a['videos'], 'shared': a['shared'], 'status': 'built' if os.path.exists(os.path.join(ROOT, f'cine3d/kinhdi/previews/{i}.jpg')) else 'needs_fix',
            'self_check': sc, 'issues': issues}

def write(cat, rows):
    p = os.path.join(ROOT, f'cine3d/kinhdi/registry/{cat}.json')
    json.dump(rows, open(p, 'w'), ensure_ascii=False, indent=1); print(cat, len(rows), '→', p)

cats = sys.argv[1:] or ['PT', 'FX', 'DH']
if 'PT' in cats: write('PT', [entry(i, 'PT', PT_SRC, *v) for i, v in PT.items()])
if 'FX' in cats: write('FX', [entry(i, 'FX', FX_SRC, sc, iss, o, r) for i, (sc, iss, o, r) in FX.items()])
if 'DH' in cats:
    try:
        sys.path.insert(0, os.path.join(ROOT, 'cine3d/kinhdi/graphics')); from dh_notes import DH  # ghi chú DH (graphics/dh_notes.py)
    except Exception:
        DH = {}
    rows = []
    for i, v in DH.items():
        e = entry(i, 'DH', DH_SRC, v[0], v[1]); e['source'] = v[2] if len(v) > 2 else DH_SRC
        if len(v) > 3: e['license'] = v[3]
        rows.append(e)
    write('DH', rows)
