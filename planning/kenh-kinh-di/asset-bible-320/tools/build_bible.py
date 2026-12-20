#!/usr/bin/env python3
"""Gom plan_320.json + cine3d/kinhdi/registry/*.json + qa_results.json → Asset Bible + Master Matrix.
Ghi: ASSET_BIBLE_320.json/.csv/.xlsx, ASSET_VIDEO_MAPPING.json, QA_REPORT.md, LICENSES.md, STATUS.json (CHECKPOINT đọc).
Dùng: python3 build_bible.py
"""
import csv, json, pathlib, collections, datetime, os
REPO = pathlib.Path(__file__).resolve().parents[4]
AB = REPO / 'planning/kenh-kinh-di/asset-bible-320'; KD = REPO / 'cine3d/kinhdi'
CATS = [('NV', 'Nhân vật 3D', 40), ('BC', 'Bối cảnh 3D', 45), ('TP', 'Trang phục', 30), ('DC', 'Đạo cụ, đồ vật', 75), ('PT', 'Phương tiện', 15),
        ('HC', 'Hoạt cảnh nhân vật', 30), ('FX', 'Hiệu ứng hình ảnh', 25), ('AT', 'Hiệu ứng âm thanh', 35), ('NH', 'Nhạc nền', 10), ('DH', 'Đồ họa, bản đồ, hồ sơ', 15)]
CATN = {c: n for c, n, _ in CATS}
ORIGIN = {'new': 'Mới', 'reused': 'Tái sử dụng', 'adapted': 'Điều chỉnh từ có sẵn'}
def load(p, d):
    try: return json.loads(pathlib.Path(p).read_text())
    except Exception: return d

def main():
    plan = load(AB / 'plan_320.json', {}); qa = load(AB / 'qa_results.json', {})
    matrix = load(REPO / 'planning/kenh-kinh-di/matrix-30-vu-an.json', {}); vids = [r[0] for r in matrix['rows']]; vname = {r[0]: r[1] for r in matrix['rows']}
    reg = {}
    for c, _, _ in CATS:
        for e in load(KD / f'registry/{c}.json', []): reg[e['id']] = e
    rows = []
    for p in plan['assets']:
        i = p['id']; c = i[:2]; e = reg.get(i, {}); q = qa.get(i, {})
        path = e.get('path', ''); pf = REPO / path.split('#')[0] if path else None
        exists = bool(pf and pf.exists())
        sc = q.get('score')
        if not e: st = 'Chưa dựng'
        elif not exists: st = 'Thiếu file'
        elif sc is None: st = 'Đã dựng, chờ QA'
        elif sc < 5: st = 'Cần sửa (FAIL)'
        else: st = 'Đạt QA'
        rows.append({'id': i, 'hang_muc': CATN[c], 'ten': e.get('name') or p['name'], 'mo_ta': e.get('desc') or p['desc'],
            'duong_dan': path, 'preview': e.get('preview', ''), 'nguon': e.get('source', ''), 'giay_phep': e.get('license', ''),
            'nguon_goc': ORIGIN.get(e.get('origin'), e.get('origin', '')), 'tai_su_dung_tu': e.get('reuse_of') or p.get('reuse') or '',
            'video_su_dung': p['videos'], 'dung_chung': len(p['videos']) > 1, 'trang_thai': st,
            'diem_qa': sc, 'xep_loai': q.get('band', ''), 'loi_can_sua': (q.get('issues') or []) + (e.get('issues') or []),
            'bang_chung_qa': (q.get('evidence') or {}).get('method', ''), 'tu_kiem_tra': e.get('self_check', '')})
    ids = [r['id'] for r in rows]; assert len(ids) == len(set(ids)) == 320
    (AB / 'ASSET_BIBLE_320.json').write_text(json.dumps({'title': 'Asset Bible 320 · Kênh kinh dị (30 vụ án bí ẩn)', 'updated': datetime.datetime.now(datetime.UTC).strftime('%Y-%m-%d %H:%M UTC'),
        'categories': {c: {'ten': n, 'so_luong': k} for c, n, k in CATS}, 'assets': rows}, ensure_ascii=False, indent=1))
    cols = list(rows[0].keys())
    with open(AB / 'ASSET_BIBLE_320.csv', 'w', newline='', encoding='utf-8-sig') as f:
        w = csv.DictWriter(f, cols); w.writeheader()
        for r in rows: w.writerow({**r, 'video_su_dung': ' '.join(r['video_su_dung']), 'loi_can_sua': ' | '.join(r['loi_can_sua']), 'dung_chung': 'Có' if r['dung_chung'] else 'Không'})
    # ánh xạ video
    mp = {}
    for v in vids:
        use = [r for r in rows if v in r['video_su_dung']]
        mp[v] = {'vu_an': vname[v], 'nhu_cau': plan['videos'].get(v, {}).get('needs', ''), 'canh_chinh': plan['videos'].get(v, {}).get('key_scenes', []),
                 'so_tai_san': len(use), 'dung_chung': [r['id'] for r in use if r['dung_chung']], 'dac_thu': [r['id'] for r in use if not r['dung_chung']],
                 'theo_hang_muc': {c: [r['id'] for r in use if r['id'].startswith(c)] for c, _, _ in CATS},
                 'san_sang': sum(1 for r in use if r['trang_thai'] == 'Đạt QA')}
    (AB / 'ASSET_VIDEO_MAPPING.json').write_text(json.dumps(mp, ensure_ascii=False, indent=1))
    # xlsx
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment
    from openpyxl.utils import get_column_letter
    wb = Workbook(); ws = wb.active; ws.title = 'ASSET_BIBLE'
    head = ['ID', 'Hạng mục', 'Tên', 'Mô tả', 'Đường dẫn', 'Preview', 'Nguồn', 'Giấy phép', 'Nguồn gốc', 'Tái sử dụng từ', 'Video sử dụng', 'Dùng chung',
            'Trạng thái sản xuất', 'Điểm QA', 'Xếp loại', 'Lỗi cần sửa', 'Bằng chứng QA']
    ws.append(head)
    fill = {'FAIL': 'F4C7C3', 'PASS BASIC': 'FCE8B2', 'PASS STANDARD': 'D9EAD3', 'PASS PRODUCTION': 'B7E1CD', 'PASS PREMIUM': '93C47D'}
    for r in rows:
        ws.append([r['id'], r['hang_muc'], r['ten'], r['mo_ta'], r['duong_dan'], r['preview'], r['nguon'], r['giay_phep'], r['nguon_goc'], r['tai_su_dung_tu'],
                   ' '.join(r['video_su_dung']), 'Có' if r['dung_chung'] else 'Không', r['trang_thai'], r['diem_qa'], r['xep_loai'], ' | '.join(r['loi_can_sua']), r['bang_chung_qa']])
        if r['xep_loai'] in fill: ws.cell(ws.max_row, 15).fill = PatternFill('solid', fgColor=fill[r['xep_loai']])
    widths = [8, 16, 30, 50, 34, 30, 28, 18, 14, 18, 30, 9, 18, 8, 16, 50, 30]
    for k, wd in enumerate(widths, 1): ws.column_dimensions[get_column_letter(k)].width = wd
    for c in ws[1]: c.font = Font(bold=True, color='FFFFFF'); c.fill = PatternFill('solid', fgColor='1F2937'); c.alignment = Alignment(wrap_text=True, vertical='center')
    ws.freeze_panes = 'C2'; ws.auto_filter.ref = ws.dimensions
    m = wb.create_sheet('MASTER_MATRIX'); m.append(['ID', 'Tên', 'Hạng mục', 'Điểm QA'] + vids)
    for r in rows: m.append([r['id'], r['ten'], r['hang_muc'], r['diem_qa']] + ['●' if v in r['video_su_dung'] else '' for v in vids])
    m.append(['', 'Số tài sản mỗi video', '', ''] + [mp[v]['so_tai_san'] for v in vids])
    for c in m[1]: c.font = Font(bold=True)
    m.freeze_panes = 'E2'; m.column_dimensions['B'].width = 32
    for k in range(5, 5 + len(vids)): m.column_dimensions[get_column_letter(k)].width = 5.5
    s = wb.create_sheet('TONG_HOP'); s.append(['Hạng mục', 'Mã', 'Kế hoạch', 'Đã dựng', 'Đạt QA ≥5', 'Điểm TB', 'Mới', 'Tái sử dụng', 'Điều chỉnh'])
    summ = {}
    for c, n, k in CATS:
        rr = [r for r in rows if r['id'].startswith(c)]; scs = [r['diem_qa'] for r in rr if r['diem_qa'] is not None]
        summ[c] = {'ten': n, 'ke_hoach': k, 'da_dung': sum(r['trang_thai'] != 'Chưa dựng' for r in rr), 'dat_qa': sum(r['trang_thai'] == 'Đạt QA' for r in rr),
                   'diem_tb': round(sum(scs) / len(scs), 2) if scs else None, 'moi': sum(r['nguon_goc'] == 'Mới' for r in rr),
                   'tai_su_dung': sum(r['nguon_goc'] == 'Tái sử dụng' for r in rr), 'dieu_chinh': sum(r['nguon_goc'] == 'Điều chỉnh từ có sẵn' for r in rr),
                   'bands': dict(collections.Counter(r['xep_loai'] or '—' for r in rr))}
        x = summ[c]; s.append([n, c, k, x['da_dung'], x['dat_qa'], x['diem_tb'], x['moi'], x['tai_su_dung'], x['dieu_chinh']])
    tot = {k: sum(v[k] for v in summ.values()) for k in ('ke_hoach', 'da_dung', 'dat_qa', 'moi', 'tai_su_dung', 'dieu_chinh')}
    s.append(['Tổng cộng', '', tot['ke_hoach'], tot['da_dung'], tot['dat_qa'], '', tot['moi'], tot['tai_su_dung'], tot['dieu_chinh']])
    for c in s[1]: c.font = Font(bold=True)
    s.column_dimensions['A'].width = 24
    wb.save(AB / 'ASSET_BIBLE_320.xlsx')
    # QA report
    L = ['# QA REPORT · Asset Bible 320', '', f"Cập nhật: {datetime.datetime.now(datetime.UTC):%Y-%m-%d %H:%M} UTC. Sinh tự động bởi `tools/build_bible.py` từ `qa_results.json` (chấm bởi `tools/qa_score.py`).", '',
         'Thang điểm: <5 FAIL (bắt buộc sửa) · 5–5,9 PASS BASIC · 6–6,9 PASS STANDARD · 7–7,9 PASS PRODUCTION · 8–10 PASS PREMIUM.', '',
         'Bằng chứng: tài sản hình được render preview thật (`cine3d/kinhdi/previews/`), kiểm tra tự động (lỗi render, ngân sách tam giác, độ sáng/tương phản) rồi chấm ảnh theo rubric cố định. Đến 20/12/2026 phần chấm ảnh dùng Claude Sonnet 5.5 vision. Từ 20/12/2026 Tổng Thống cấm dùng thêm API trả phí, nên Claude Code tự xem ảnh preview hoặc chuỗi khung trích từ clip MP4 và ghi điểm vào `qa_manual.json`; mỗi điểm khóa theo sha1 của file bằng chứng, file đổi thì điểm tự mất hiệu lực. Hoạt cảnh HC được chấm bằng clip chuyển động (`cine3d/kinhdi/clips/HC*.mp4`), không dùng ảnh tĩnh; âm thanh được đo trực tiếp từ file (LUFS, true peak, clipping, im lặng, stereo, mối nối vòng lặp, độ rộng phổ). Không có điểm nào được chấm khi chưa có bằng chứng; chi tiết từng tài sản trong `qa_results.json`.', '',
         '## Tổng hợp', '', '| Hạng mục | Kế hoạch | Đã dựng | Đạt ≥5 | Điểm TB | Mới | Tái sử dụng | Điều chỉnh | Phân bố |', '|---|---|---|---|---|---|---|---|---|']
    for c, n, k in CATS:
        x = summ[c]; L.append(f"| {c} {n} | {k} | {x['da_dung']} | {x['dat_qa']} | {x['diem_tb'] if x['diem_tb'] is not None else '—'} | {x['moi']} | {x['tai_su_dung']} | {x['dieu_chinh']} | {', '.join(f'{b}: {v}' for b, v in sorted(x['bands'].items()))} |")
    L += [f"| **Tổng** | **{tot['ke_hoach']}** | **{tot['da_dung']}** | **{tot['dat_qa']}** | | {tot['moi']} | {tot['tai_su_dung']} | {tot['dieu_chinh']} | |", '',
          f"Video có danh sách tài sản: {sum(1 for v in mp.values() if v['so_tai_san'] > 0)}/30 · ID trùng: 0 · tài sản thiếu file: {sum(r['trang_thai'] == 'Thiếu file' for r in rows)}", '',
          '## Tài sản FAIL hoặc chưa đạt', '']
    bad = [r for r in rows if r['trang_thai'] != 'Đạt QA']
    L += [f"- {r['id']} {r['ten']} — {r['trang_thai']}{' · ' + str(r['diem_qa']) if r['diem_qa'] is not None else ''}: {'; '.join(r['loi_can_sua'])[:200]}" for r in bad] or ['Không có.']
    L += ['', '## Cần nâng cấp (PASS BASIC, 5–5,9)', '']
    L += [f"- {r['id']} {r['ten']} ({r['diem_qa']}): {'; '.join(r['loi_can_sua'])[:200]}" for r in rows if r['xep_loai'] == 'PASS BASIC'] or ['Không có.']
    L += ['', '## Sẵn sàng theo video', '', '| Video | Vụ án | Tài sản | Đạt QA | Dùng chung | Đặc thù |', '|---|---|---|---|---|---|']
    L += [f"| {v} | {x['vu_an']} | {x['so_tai_san']} | {x['san_sang']} | {len(x['dung_chung'])} | {len(x['dac_thu'])} |" for v, x in mp.items()]
    (AB / 'QA_REPORT.md').write_text('\n'.join(L) + '\n')
    # licenses
    lic = collections.defaultdict(list)
    for r in rows:
        if r['giay_phep']: lic[(r['giay_phep'], r['nguon'])].append(r['id'])
    LL = ['# LICENSES · Asset Bible 320', '', 'Mọi tài sản đều dựng procedural bằng mã của dự án, tự sáng tác, hoặc lấy từ nguồn CC0/giấy phép mở. Không dùng tài sản có bản quyền, không dùng API trả phí để tạo tài sản.', '',
          '## Thành phần nền tảng', '', '| Thành phần | Giấy phép |', '|---|---|',
          '| three.js r170 (qua Lemo-Opuscar v2.0.0, ghim `439b98af`) | MIT |', '| Lemo-Opuscar (mã) | MIT |', '| Engine Cine3D (`cine3d/engine`), bộ `cine3d/kinhdi` | Mã của dự án |',
          '| Poly Haven (nếu tài sản ghi nguồn Poly Haven) | CC0 |', '| Nhạc ACE-Step có sẵn (`cine3d/music`) | MIT (mô hình), bản nhạc thuộc dự án |', '| Font DejaVu | Bitstream Vera / public domain |', '',
          '## Theo tài sản', '', '| Giấy phép | Nguồn | Số lượng | ID |', '|---|---|---|---|']
    for (l, s_), v in sorted(lic.items(), key=lambda kv: -len(kv[1])):
        LL.append(f"| {l} | {s_} | {len(v)} | {', '.join(v[:12])}{' …' if len(v) > 12 else ''} |")
    LL += ['', 'Ghi chú an toàn nội dung: nhân vật là người minh họa trung tính (không tái hiện người thật), không thi thể, thương tích, máu, vũ khí tấn công hay cảnh gây án; chữ, mật mã, nhãn trên đồ vật là tự sáng tác, không logo/thương hiệu thật.']
    (AB / 'LICENSES.md').write_text('\n'.join(LL) + '\n')
    (AB / 'STATUS.json').write_text(json.dumps({'summary': summ, 'total': tot}, ensure_ascii=False, indent=1))
    # CHECKPOINT
    log = load(AB / 'batches.json', [])
    C = ['# CHECKPOINT · Asset Bible 320', '', f"Cập nhật {datetime.datetime.now(datetime.UTC):%Y-%m-%d %H:%M} UTC · nhánh `kenh-kinh-di/asset-bible-320` (tạo từ `kenh-kinh-di/matrix-30-vu-an`). Sinh bởi `tools/build_bible.py`.", '',
         f"**Tổng: {tot['da_dung']}/320 đã dựng · {tot['dat_qa']}/320 đạt QA ≥ 5 · video có ánh xạ: {sum(1 for v in mp.values() if v['so_tai_san'] > 0)}/30.**", '',
         '| Hạng mục | Kế hoạch | Đã dựng | Đạt QA | Còn thiếu (ID) |', '|---|---|---|---|---|']
    for c, n, k in CATS:
        miss = [r['id'] for r in rows if r['id'].startswith(c) and r['trang_thai'] != 'Đạt QA']
        C.append(f"| {c} {n} | {k} | {summ[c]['da_dung']} | {summ[c]['dat_qa']} | {(', '.join(miss[:10]) + (' …' if len(miss) > 10 else '')) or '—'} |")
    C += ['', '## Nhật ký lô', '', '| Lô | Thời gian | Nội dung | Commit |', '|---|---|---|---|'] + [f"| {b['lo']} | {b['t']} | {b['noi_dung']} | {b.get('commit', '')} |" for b in log]
    C += ['', '## Tiếp tục từ đây (phiên mới)', '',
          '1. `git fetch origin kenh-kinh-di/asset-bible-320 && git checkout kenh-kinh-di/asset-bible-320`.',
          '2. Cài toolchain: `sh cine3d/setup.sh` (hoặc chỉ clone Lemo-Opuscar ghim `439b98af` vào /root/lemo-opuscar + `npm ci`), `pip install numpy scipy pillow soundfile openpyxl`.',
          '3. Đọc `AGENTS.md`, `cine3d/kinhdi/CONTRACT.md`, bảng trên: làm các ID "Còn thiếu"; FAIL xem `QA_REPORT.md`.',
          '4. Sau mỗi lô: `qa_score.py --ids …` → sửa → `build_bible.py` → commit + push.', '',
          'Không làm lại tài sản đã "Đạt QA". Không merge `main` khi chưa được duyệt.']
    (AB / 'CHECKPOINT.md').write_text('\n'.join(C) + '\n')
    print(json.dumps(tot, ensure_ascii=False))

if __name__ == '__main__': main()
