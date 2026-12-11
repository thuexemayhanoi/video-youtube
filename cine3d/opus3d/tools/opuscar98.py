#!/usr/bin/env python3
"""Danh mục OPUSCAR 98 (98 phong cách điện ảnh theo 98 phim Oscar Best Picture) — đọc trực tiếp từ thư viện Lemo-Opuscar.
Không sao chép prompt vào repo (prompt là tài liệu CC BY-NC của LemoLab, chỉ được dùng để làm phim của mình): công cụ đọc tại chỗ.

  python3 tools/opuscar98.py list [--render 3D|2.5D|2D]      bảng tóm tắt
  python3 tools/opuscar98.py show <số>                        đầy đủ: mô tả, prompt, shot, hướng dẫn đạo diễn
  python3 tools/opuscar98.py md > docs/OPUSCAR98.md           bảng Markdown (không có prompt) + ánh xạ sang 5 preset Opus3D
  python3 tools/opuscar98.py json <số> [<số>…]                trích JSON để nạp vào trang phim (?o98=…)
"""
import json, os, sys
LIB = os.environ.get('LIB') or os.environ.get('LEMO_OPUSCAR_HOME') or os.path.expanduser('~/lemo-opuscar')
SRC = os.path.join(LIB, 'styleboard', 'opuscar98_styles.json')
CACHE = os.path.join(os.environ.get('CINE3D_OPT', os.path.expanduser('~/.cine3d')), 'opuscar98_styles.json')
# setup.sh của Lemo đặt lại sparse-checkout mỗi lần cập nhật → styleboard/ biến mất; giữ bản sao ở ~/.cine3d (install.sh tạo)
if os.path.exists(SRC):
    try:
        os.makedirs(os.path.dirname(CACHE), exist_ok=True)
        if not os.path.exists(CACHE) or os.path.getmtime(SRC) > os.path.getmtime(CACHE): open(CACHE, 'wb').write(open(SRC, 'rb').read())
    except OSError: pass
elif os.path.exists(CACHE): SRC = CACHE
else:
    sys.exit(f'không thấy {SRC} (và {CACHE}): chạy  git -C {LIB} sparse-checkout add /styleboard/  rồi chạy lại (install.sh làm việc này)')
D = json.load(open(SRC)); F = D['films']
# preset Opus3D gần nhất cho các phong cách 3D/2.5D (để dựng nhanh bằng bộ kit, rồi tinh chỉnh theo prompt)
NEAR = {1: 'photoreal', 5: 'photoreal', 9: 'stylized', 19: 'photoreal', 21: 'photoreal', 32: 'photoreal', 34: 'stylized', 38: 'stylized', 41: 'cel',
        44: 'photoreal', 47: 'photoreal', 49: 'photoreal', 58: 'photoreal', 67: 'clay', 70: 'photoreal', 80: 'photoreal', 87: 'photoreal',
        90: 'stylized', 95: 'stylized', 96: 'photoreal', 98: 'photoreal'}
cmd = sys.argv[1] if len(sys.argv) > 1 else 'list'
if cmd == 'list':
    r = sys.argv[sys.argv.index('--render') + 1] if '--render' in sys.argv else None
    for f in F:
        if r and f['render'] != r: continue
        print(f"{f['no']:>3} {f['year']:<8} {f['render']:<4} {f['title'][:34]:<34} {f['style_en']}")
elif cmd == 'show':
    n = int(sys.argv[2]); f = next(x for x in F if x['no'] == n)
    for k in ('no', 'year', 'title', 'style_en', 'render', 'dim', 'blend_en', 'desc_en', 'prompt_en', 'direction_en', 'shots', 'refs'):
        v = f.get(k); print(f'## {k}\n{json.dumps(v, ensure_ascii=False, indent=1) if isinstance(v, (list, dict)) else v}\n')
elif cmd == 'json':
    ids = set(map(int, sys.argv[2:])); print(json.dumps([f for f in F if f['no'] in ids], ensure_ascii=False, indent=1))
elif cmd == 'md':
    ch = {c['id']: f"{c['en']} ({c['years']})" for c in D['chapters']}
    cnt = {k: sum(1 for f in F if f['render'] == k) for k in ('2D', '2.5D', '3D')}
    print('# OPUSCAR 98 — danh mục phong cách (đọc từ thư viện, không chép prompt)\n')
    print(f"Nguồn: `$LIB/styleboard/opuscar98_styles.json` (Lemo-Opuscar by Lemomo (LemoLab), {D['film']}). Tổng {len(F)} phong cách: "
          f"{cnt['2D']} 2D · {cnt['2.5D']} 2.5D · {cnt['3D']} 3D. Xem prompt đầy đủ: `python3 tools/opuscar98.py show <số>`.\n")
    print('> Giấy phép: prompt/tài liệu là CC BY-NC 4.0 + quyền bổ sung để làm phim của mình (kể cả thương mại). Không đưa nguyên văn vào repo công khai, '
          'không bán lại. Phim tham chiếu chỉ để học ngữ pháp hình ảnh — không tái tạo nhân vật/cảnh của phim gốc.\n')
    print('| # | Năm | Phim (tham chiếu) | Phong cách | Dựng | Preset Opus3D gần nhất |\n|---|---|---|---|---|---|')
    for f in F:
        print(f"| {f['no']} | {f['year']} | {f['title']} | {f['style_en']} | {f['render']} | {NEAR.get(f['no'], '— (2D: dùng style 2D của thư viện)')} |")
    print('\nChương: ' + ' · '.join(f'{k} = {v}' for k, v in ch.items()))
