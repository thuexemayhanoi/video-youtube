# sheet.py — gộp SEO của mọi phim trong pack/ thành một bảng, cùng cột và định dạng với bảng SEO 12 phim cũ
import json, glob, os, copy, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment
S = openpyxl.load_workbook('/home/claude/w30/seo12.xlsx'); s = S['SEO phim dai']; n = S['Ghi chú']; s.delete_rows(2, s.max_row)
R = [json.load(open(f)) | {'_f': os.path.basename(f)} for f in glob.glob('/home/claude/w30/pack/*-seo.json')]; R.sort(key=lambda d: d['code'])
for i, d in enumerate(R, 2):
    b = d['_f'][:-9]; th = [os.path.basename(x) for x in glob.glob(f"/home/claude/w30/pack/{d['code']}_thumbnail*.jpg")][0]; T = d['title_options']; alt = [t for t in T if t != d['title']]
    row = [d['code'], d['film'], d['title'], '\n'.join(alt), d['description'], ', '.join(d['tags']), ' '.join(d['hashtags']), d['metadata']['duration'], b + '.mp4', th, b + '.srt', d['_f'], 'Không', 'Riêng tư (chờ duyệt)', 'Chưa đăng']
    for j, v in enumerate(row, 1): c = s.cell(i, j, v); c.font = Font(name='Arial', size=10); c.alignment = Alignment(vertical='top', wrap_text=True)
    s.row_dimensions[i].height = 150
for r in n.iter_rows():
    for c in r: c.value = None
for i, t in enumerate(['Cột "Trạng thái đăng" là ô tự điền sau khi tải video lên YouTube.', 'Theo luật kênh: "Không dành cho trẻ em", để Riêng tư cho đến khi chủ kênh duyệt.', 'Mỗi phim có 3 tệp trên Drive cùng thư mục này: thumbnail .jpg, phụ đề .srt, SEO .json. Video .mp4 gửi trong khung chat Claude ngày 23/12/2026.'], 1): n.cell(i, 1, t).font = Font(name='Arial', size=10); n.cell(i, 1).alignment = Alignment(wrap_text=True, vertical='top')
o = '/home/claude/w30/pack/SEO 30 phim dai 2026-12-23.xlsx'; S.save(o); print(len(R), 'phim ·', o)
