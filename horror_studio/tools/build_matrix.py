"""Master Asset Matrix of a film: every picture, sound, voice and shot in one workbook, made from film.json.
    python tools/build_matrix.py HF01"""

import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FILM = sys.argv[1] if len(sys.argv) > 1 else "HF01"
sys.path[:0] = [str(ROOT), str(ROOT / "docs"), str(ROOT / "films" / FILM)]

from openpyxl import Workbook
from openpyxl.formatting.rule import CellIsRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter as L
from openpyxl.worksheet.datavalidation import DataValidation

import horror
import inventory
from assets import A
from engine.cfg import FPS
from qa import rules

film = horror.read(ROOT / "films" / FILM / "film.json")
need = rules.check(film, ROOT / "films" / FILM)["need"]
wb = Workbook()
HEAD, LINE = PatternFill("solid", fgColor="1F2A36"), Border(bottom=Side("thin", color="D5DAE0"))


def sheet(name, head, rows, wide, freeze="C2"):
    ws = wb.create_sheet(name)
    ws.append(head)
    for r in rows:
        ws.append(r)
    for c in ws[1]:
        c.font, c.fill, c.alignment = Font(name="Arial", size=10, bold=True, color="FFFFFF"), HEAD, Alignment(wrap_text=True, vertical="center")
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.font, c.alignment, c.border = Font(name="Arial", size=10), Alignment(wrap_text=True, vertical="top"), LINE
    for i, w in enumerate(wide, 1):
        ws.column_dimensions[L(i)].width = w
    ws.row_dimensions[1].height = 30
    ws.freeze_panes = freeze
    ws.auto_filter.ref = ws.dimensions
    return ws


kind = {"cast": ("CH", "Nhân vật diễn"), "figures": ("FG", "Nhân vật toàn thân"), "plates": ("EN", "Bối cảnh")}
rows, ids, count = [], {}, Counter()
for f, a in A.items():
    k = f.split("/")[1]
    code, group = kind[k]
    if k == "plates" and "/ins-" in f:
        code, group = "PR", "Đạo cụ cận"
    count[code] += 1
    ids[f] = f"{FILM}-{code}-{count[code]:03d}"
    used = need[f]
    size = {"CH": "2048×2048", "FG": "1536×2560"}.get(code, "2560×1440 trở lên")
    rows.append([ids[f], group, a["vn"], "CẦN TẠO", a["prio"], len(used), ", ".join(used), size, a["prompt"], a["check"], f, "Ảnh AI (chủ repo chọn công cụ)", "", a["reuse"]])
rows.sort(key=lambda r: (r[4], r[0]))
ws = sheet("Ảnh AI cần tạo", ["Mã", "Nhóm", "Tên", "Trạng thái", "Lô", "Số cảnh dùng", "Dùng ở cảnh", "Kích thước", "Prompt tiếng Anh", "Tiêu chí nhận ảnh", "Tệp đích", "Nguồn", "Điểm QA", "Dùng lại cho phim sau"], rows, [14, 17, 30, 12, 6, 9, 24, 15, 80, 42, 34, 22, 9, 24], "D2")
dv = DataValidation(type="list", formula1='"CẦN TẠO,ĐÃ TẠO,PASS,HOLD"')
ws.add_data_validation(dv)
dv.add(f"D2:D{len(rows) + 1}")
for v, c in (("PASS", "C9E7CB"), ("HOLD", "F6D6C9"), ("ĐÃ TẠO", "FBE9B7")):
    ws.conditional_formatting.add(f"D2:D{len(rows) + 1}", CellIsRule(operator="equal", formula=[f'"{v}"'], fill=PatternFill("solid", bgColor=c)))
n_img = len(rows) + 1

size_vn = dict(ECU="Đặc tả", CU="Cận", MCU="Trung cận", MS="Trung")
mv = dict(static="Đứng yên", push="Đẩy vào", slow_push="Đẩy chậm", pull="Lùi ra", slide_l="Trượt trái", slide_r="Trượt phải", rise="Nâng", sink="Hạ", creep="Tiến rình", handheld="Cầm tay")
haunt_vn = dict(door="cửa", thing="đồ vật", shadow="bóng", figure="người")
rows, props, moves, faces, sounds = [], defaultdict(list), Counter(), defaultdict(list), defaultdict(list)
for s in film["shots"]:
    cam = s.get("cam", "")
    cam = cam.get("move", "") if isinstance(cam, dict) else cam
    a = s.get("actor", {})
    h = []
    for q in s.get("haunts", []):
        q = dict(film["sets"][s["set"]].get("things", {}).get(q.get("ref"), {}), **q)
        h.append(f"{haunt_vn[q['type']]} {q.get('ref') or q.get('file', '').split('/')[-1].replace('.webp', '')}".strip())
        props[(q["type"], q.get("ref") or q.get("file", "bóng").split("/")[-1].replace(".webp", ""), s.get("set"))].append(s["id"])
    if a:
        faces[(film["cast"][a["who"]]["name"], a["mood"], a["beat"])].append(s["id"])
    for q in s.get("sfx", []):
        sounds[q["type"]].append(s["id"])
    moves[cam] += 1
    says = " / ".join(f"{film['cast'][q['who']]['name']}: “{q['text']}”" for q in horror.lines(s))
    w = s.get("weather", {})
    rows.append([s["id"], f"{s['scene']}. {film['scenes'][str(s['scene'])]}", round(s["start"] / FPS, 2), s["secs"], {"room": "Bối cảnh", "actor": "Diễn viên", "card": "Chữ"}[s["kind"]], size_vn.get(s.get("size"), "Toàn / đồ vật" if s["kind"] == "room" else ""),
                 mv.get(cam, ""), film["sets"][s["set"]]["name"] if s.get("set") else "Nền đen", film["cast"][a["who"]]["name"] if a else "", f"{a['mood']} · {a['beat']}" if a else "", ", ".join(h), "chớp" if w.get("bolts") else "", says, ", ".join(q["type"] for q in s.get("sfx", [])), s.get("note", "")])
ws2 = sheet("Shot list", ["Cảnh", "Trường đoạn", "Bắt đầu (s)", "Dài (s)", "Loại", "Cỡ cảnh", "Máy quay", "Bối cảnh", "Diễn viên", "Tâm trạng · hành động", "Thứ chuyển động", "Khác", "Thoại", "Tiếng động", "Ghi chú đạo diễn"], rows, [8, 22, 10, 8, 11, 13, 12, 28, 20, 22, 28, 8, 56, 26, 46])
n_shot = len(rows) + 1

vo = [[film["cast"][k]["name"], c.get("age", ""), c["voice"], c.get("lock", "Chỉ có giọng"), sum(1 for s in film["shots"] for q in horror.lines(s) if q["who"] == k), sum(1 for s in film["shots"] if s.get("actor", {}).get("who") == k), ", ".join(ids.get(p["file"], "") for p in c["plates"].values())] for k, c in film["cast"].items()]
sheet("Nhân vật", ["Nhân vật", "Tuổi", "Giọng Kokoro", "Nhận diện bị khoá", "Số câu", "Số cảnh diễn", "Ảnh gốc"], vo, [30, 8, 16, 70, 9, 13, 30], "B2")
sheet("Biểu cảm", ["Diễn viên", "Tâm trạng", "Hành động", "Số cảnh", "Cảnh"], [[*k, len(v), ", ".join(v)] for k, v in sorted(faces.items())], [30, 14, 18, 9, 60], "A2")
sheet("Chuyển động", ["Loại", "Tên", "Bối cảnh", "Số cảnh", "Cảnh"], [[haunt_vn[k[0]], k[1], film["sets"][k[2]]["name"], len(v), ", ".join(v)] for k, v in sorted(props.items(), key=str)], [12, 24, 40, 9, 50], "A2")
mus = [["Nhạc", m["type"], m["from"] + (f"–{m['to']}" if "to" in m else ""), "Tổng hợp khi trộn, không cần tạo tệp"] for m in film["music"]]
sheet("Âm thanh", ["Loại", "Tên", "Cảnh", "Trạng thái"], [["Tiếng động", k, ", ".join(sorted(set(v))), "Tổng hợp khi trộn, không cần tạo tệp"] for k, v in sorted(sounds.items())] + mus, [14, 18, 90, 40], "A2")
sheet("Kiểm kê công nghệ", ["Nhóm", "Module", "Nguồn", "Kết luận", "Nằm ở", "Đã làm / còn thiếu", "Giấy phép"], [[g, m, s, inventory.NAMES[t], w, d, l] for g, m, s, t, w, d, l in inventory.R], [13, 38, 44, 24, 34, 60, 34])

ws = wb.active
ws.title = "Tổng quan"
A1, S = "'Ảnh AI cần tạo'!", "'Shot list'!"
info = [("Phim", film["title"]), ("Số cảnh", f"=COUNTA({S}A2:A{n_shot})"), ("Thời lượng (giây)", f"=SUM({S}D2:D{n_shot})"), ("Thời lượng (phút)", "=ROUND(B4/60,1)"), ("Cảnh diễn viên", f'=COUNTIF({S}E2:E{n_shot},"Diễn viên")'), ("Cảnh bối cảnh, đồ vật", f'=COUNTIF({S}E2:E{n_shot},"Bối cảnh")'),
        ("", ""), ("Ảnh AI cần có", f"=COUNTA({A1}A2:A{n_img})"), ("– Lô 1 (làm trước)", f"=COUNTIF({A1}E2:E{n_img},1)"), ("– Lô 2", f"=COUNTIF({A1}E2:E{n_img},2)"), ("Đã PASS", f'=COUNTIF({A1}D2:D{n_img},"PASS")'), ("HOLD", f'=COUNTIF({A1}D2:D{n_img},"HOLD")'), ("Tiến độ ảnh", "=B12/B9")]
for g in ("Nhân vật diễn", "Nhân vật toàn thân", "Bối cảnh", "Đạo cụ cận"):
    info.append((f"Ảnh: {g}", f'=COUNTIF({A1}B2:B{n_img},"{g}")'))
ws.append(["Master Asset Matrix", ""])
for r in info:
    ws.append(list(r))
for row in ws.iter_rows():
    for c in row:
        c.font = Font(name="Arial", size=11, bold=c.column == 1)
        c.alignment = Alignment(horizontal="left")
ws["A1"].font = Font(name="Arial", size=15, bold=True)
ws["B14"].number_format = "0%"
ws.column_dimensions["A"].width, ws.column_dimensions["B"].width = 30, 28
out = ROOT / "films" / FILM / "MASTER_ASSET_MATRIX.xlsx"
wb.save(out)
(ROOT / "films" / FILM / "asset_matrix.json").write_text(json.dumps([dict(id=ids[f], file=f, status="CAN_TAO", shots=need[f], **a) for f, a in A.items()], ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
t = Counter(r[3] for r in inventory.R)
md = ["# Kiểm kê công nghệ", "", "Tạo tự động từ `docs/inventory.py` bằng `tools/build_matrix.py`. Mã nguồn đọc ngày 31/12/2026.", "", "| Kết luận | Số module |", "|---|---:|"] + [f"| {inventory.NAMES[k]} | {t[k]} |" for k in inventory.NAMES] + ["", "| Nhóm | Module | Nguồn | Kết luận | Nằm ở | Đã làm / còn thiếu | Giấy phép |", "|---|---|---|---|---|---|---|"]
md += [f"| {g} | {m} | {s} | {inventory.NAMES[k]} | `{w}` | {d} | {l} |" for g, m, s, k, w, d, l in inventory.R]
(ROOT / "docs" / "TECH_INVENTORY.md").write_text("\n".join(md) + "\n", encoding="utf-8")
print(out, dict(t), "pictures", n_img - 1, dict(count), "faces", len(faces), "moods", sorted({k[1] for k in faces}), "beats", len({k[2] for k in faces}), "moves", dict(moves), "moving", len(props), "sfx", len(sounds), "music", len(mus))
