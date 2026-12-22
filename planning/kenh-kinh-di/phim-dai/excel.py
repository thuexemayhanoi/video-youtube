#!/usr/bin/env python3
"""Xuất out/PHIM_DAI_30.xlsx (SRT + thumbnail + metadata SEO của mọi phim, không chứa video) và out/KAxx.json."""
import json, pathlib, csv, subprocess
from openpyxl import Workbook; from openpyxl.styles import Font, PatternFill, Alignment, Border, Side; from openpyxl.drawing.image import Image as XI; from openpyxl.utils import get_column_letter as L
from PIL import Image
H = pathlib.Path(__file__).resolve().parent; O = H / 'out'; R = {r['ID']: r for r in csv.DictReader(open(H.parent / 'matrix-30-vu-an.csv', encoding='utf-8-sig'))}
wb = Workbook(); HF = Font(bold=True, color='FFFFFF', name='Arial', size=10); HP = PatternFill('solid', fgColor='7A1F18'); BF = Font(name='Arial', size=10); TH = Side(style='thin', color='D9D4CC'); BD = Border(TH, TH, TH, TH)
def head(ws, cols, freeze):
    for i, (n, w) in enumerate(cols, 1): c = ws.cell(1, i, n); c.font = HF; c.fill = HP; c.alignment = Alignment(vertical='center', wrap_text=True); ws.column_dimensions[L(i)].width = w
    ws.row_dimensions[1].height = 30; ws.freeze_panes = freeze
def put(ws, r, vals):
    for i, v in enumerate(vals, 1): c = ws.cell(r, i, v); c.font = BF; c.alignment = Alignment(vertical='top', wrap_text=True); c.border = BD
def mmss(t): return f'{int(t)//60:02d}:{int(t)%60:02d}'
A = wb.active; A.title = 'Tổng hợp 30 phim'; head(A, [('ID', 7), ('Thumbnail', 36), ('Vụ án', 24), ('Quốc gia', 14), ('Năm', 11), ('Ưu tiên', 8), ('Thời lượng', 11), ('Tiêu đề YouTube', 42), ('Mô tả (kèm mốc chương)', 80), ('Từ khóa chính', 24), ('Từ khóa', 46), ('Hashtag', 34), ('Slug', 30), ('Trạng thái', 14), ('File video', 14)], 'C2')
B = wb.create_sheet('Metadata SEO'); head(B, [('ID', 7), ('Tiêu đề', 46), ('Số ký tự tiêu đề', 11), ('Mô tả', 80), ('Từ khóa', 50), ('Hashtag', 36), ('Ngôn ngữ', 10), ('Danh mục YouTube', 16), ('Nhãn nội dung AI', 24), ('Nguồn tham khảo', 60), ('JSON đầy đủ', 60)], 'B2')
C = wb.create_sheet('Phụ đề SRT'); head(C, [('ID', 7), ('Vụ án', 26), ('Số câu phụ đề', 11), ('SRT phần 1', 90), ('SRT phần 2 (nối tiếp, nếu dài)', 60)], 'C2')
D = wb.create_sheet('Phụ đề từng dòng'); head(D, [('ID', 7), ('STT', 7), ('Bắt đầu', 14), ('Kết thúc', 14), ('Lời thoại', 100)], 'A2'); dr = 2
for n, K in enumerate(sorted(R), 2):
    r = R[K]; done = (O / f'{K}.mp4').exists(); p = H / f'kichban/{K}.json'
    if not p.exists() or not done: put(A, n, [K, '', r['Vụ án'], r['Quốc gia'], r['Năm'], int(r['Ưu tiên']), '', '', '', '', '', '', '', 'Đang làm', '']); put(B, n, [K]); put(C, n, [K, r['Vụ án']]); continue
    S = json.load(open(p)); s = S['seo']; dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', O / f'{K}.mp4'], capture_output=True, text=True).stdout)
    ch = json.load(open(O / f'{K}.chapters.json')); tags = [t if t.startswith('#') else '#' + t for t in s['hashtag']]
    mo = s['mo_ta'].strip() + '\n\nCÁC CHƯƠNG\n' + '\n'.join(f'{mmss(t)} {x}' for t, x in ch) + '\n\nNGUỒN THAM KHẢO\n' + '\n'.join(f"• {q['ten']}: {q['url']}" for q in S['nguon']) + '\n\nHình ảnh là tái dựng 3D minh họa, không phải tư liệu thật. Giọng đọc tạo bằng AI.\n\n' + ' '.join(tags)
    J = dict(id=K, vu_an=r['Vụ án'], tieu_de=s['tieu_de'], mo_ta=mo, tu_khoa_chinh=s['tu_khoa_chinh'], tu_khoa=s['tu_khoa'], hashtag=tags, slug=s['slug'], ngon_ngu='vi', danh_muc='Giáo dục', thoi_luong=mmss(dur), chuong=[dict(moc=mmss(t), ten=x) for t, x in ch], nhan_ai='Có: giọng đọc AI, hình 3D tái dựng', danh_cho_tre_em=False, thumbnail=f'{K}.jpg', phu_de=f'{K}.srt', video=f'{K}.mp4', nguon=S['nguon']); js = json.dumps(J, ensure_ascii=False, indent=1); (O / f'{K}.json').write_text(js)
    put(A, n, [K, '', r['Vụ án'], r['Quốc gia'], r['Năm'], int(r['Ưu tiên']), mmss(dur), s['tieu_de'], mo, s['tu_khoa_chinh'], ', '.join(s['tu_khoa']), ' '.join(tags), s['slug'], 'Xong', f'{K}.mp4']); A.row_dimensions[n].height = 145
    t = O / f'_t_{K}.jpg'; Image.open(O / f'{K}.jpg').resize((480, 270)).save(t, quality=85); im = XI(str(t)); im.width, im.height = 248, 140; A.add_image(im, f'B{n}')
    put(B, n, [K, s['tieu_de'], None, mo, ', '.join(s['tu_khoa']), ' '.join(tags), 'vi', 'Giáo dục', J['nhan_ai'], '\n'.join(f"{q['ten']}: {q['url']}" for q in S['nguon']), js[:32000]]); B.cell(n, 3, f'=LEN(B{n})').font = BF; B.row_dimensions[n].height = 145
    srt = (O / f'{K}.srt').read_text().strip(); cues = [c.split('\n') for c in srt.split('\n\n')]; cut = len(srt)
    if cut > 32000: cut = srt.rfind('\n\n', 0, 32000)
    put(C, n, [K, r['Vụ án'], len(cues), srt[:cut], srt[cut:].strip()]); C.row_dimensions[n].height = 145
    for c in cues: a, b = c[1].split(' --> '); put(D, dr, [K, int(c[0]), a, b, ' '.join(c[2:])]); dr += 1
for ws in (A, B, D): ws.auto_filter.ref = ws.dimensions
wb.save(O / 'PHIM_DAI_30.xlsx'); [t.unlink() for t in O.glob('_t_*.jpg')]; print('OK', O / 'PHIM_DAI_30.xlsx', dr - 2, 'dòng phụ đề')
