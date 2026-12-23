#!/usr/bin/env python3
"""Sổ tài sản Linh Thú (A08): đọc và ghi DANH_MUC_TAI_SAN_557.xlsx, xuất manifest cho bảng mẫu.
  so_tai_san.py manifest                 → qa/manifest.json (mã → tên, nhóm, file, đợt)
  so_tai_san.py dat  D01 D02 --commit abc [--diem 82] [--ghichu "…"]   đánh dấu "QA đạt"
  so_tai_san.py loi  D03 --ghichu "lý do"
  so_tai_san.py commit abc123 D01-D22     điền mã commit cho một dải
  so_tai_san.py dem                       đếm theo nhóm
"""
import sys, json, os, re, argparse, collections
import openpyxl
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')); X = os.path.join(ROOT, 'channels/linh-thu-thuy-mac/DANH_MUC_TAI_SAN_557.xlsx'); QA = os.path.join(ROOT, 'qa'); SH = 'Tài sản 557'
def bung(L):
    out = []
    for a in L:
        for p in a.split(','):
            m = re.fullmatch(r'([A-Z])(\d+)-(?:[A-Z])?(\d+)', p); out += [f'{m[1]}{i:0{len(m[2])}d}' for i in range(int(m[2]), int(m[3]) + 1)] if m else [p]
    return out
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('lenh'); ap.add_argument('ma', nargs='*'); ap.add_argument('--commit'); ap.add_argument('--diem'); ap.add_argument('--ghichu'); ap.add_argument('--anh'); a = ap.parse_args()
    wb = openpyxl.load_workbook(X); ws = wb[SH]; H = {c.value: i for i, c in enumerate(next(r for r in ws.iter_rows(max_row=6) if any(c.value == 'Mã' for c in r)))}; rows = {r[H['Mã']].value: r for r in ws.iter_rows() if r[H['Mã']].value and r[H['Mã']].value != 'Mã'}
    col = lambda r, k: r[next(i for h, i in H.items() if h and (h == k or h.startswith(k)))]
    if a.lenh == 'manifest':
        os.makedirs(QA, exist_ok=True); M = {m: {'ten': col(r, 'Tên').value, 'nhom': col(r, 'Nhóm').value, 'file': col(r, 'File đích').value, 'dot': col(r, 'Đợt').value, 'mota': col(r, 'Đặc điểm').value or col(r, 'Cấu tạo').value} for m, r in rows.items()}
        json.dump(M, open(os.path.join(QA, 'manifest.json'), 'w'), ensure_ascii=False, indent=0); print(len(M)); return
    if a.lenh == 'dem':
        c = collections.Counter((m[0], col(r, 'Trạng thái').value) for m, r in rows.items()); [print(k, v) for k, v in sorted(c.items(), key=str)]; return
    if a.lenh == 'commit':
        a.commit, a.ma = a.ma[0], a.ma[1:]
    for m in bung(a.ma):
        r = rows[m]
        if a.lenh == 'dat':
            col(r, 'Trạng thái').value = 'QA đạt'; img = a.anh or f'qa/assets/{m}.jpg'
            if os.path.exists(os.path.join(ROOT, img)): col(r, 'Ảnh QA').value = img
        elif a.lenh == 'loi': col(r, 'Trạng thái').value = 'Lỗi'
        if a.commit: col(r, 'Commit').value = a.commit
        g = ((f'Điểm QA {a.diem}/100. ' if a.diem else '') + (a.ghichu or '')).strip()
        if g: col(r, 'Ghi chú').value = g
    wb.save(X); print('ok', len(bung(a.ma)))
main()
