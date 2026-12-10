import json, re, sys
from pathlib import Path
TEMPO = 1.1
def t(s):
    h, m, rest = s.split(":"); sec, ms = rest.split(",")
    return int(h) * 3600 + int(m) * 60 + int(sec) + int(ms) / 1000
cues = []
for blk in Path(sys.argv[1]).read_text(encoding="utf-8").strip().split("\n\n"):
    ln = blk.splitlines(); a, b = ln[1].split(" --> "); cues.append((t(a), t(b), " ".join(ln[2:])))
# scenes on sentence boundaries: (name, scene_start, scene_end, [(element, first_cue, last_cue, role)])
SCENES = [
 ("scene-01-anh-sang", 0.0, 16.68, [("sun", 1, 3, "Mở đầu: Mặt Trời và câu hỏi"), ("beam", 4, 8, "Ánh sáng trắng là hỗn hợp nhiều màu"), ("spectrum", 9, 10, "Mỗi màu một bước sóng")]),
 ("scene-02-tan-xa", 16.68, 40.03, [("earth", 11, 11, "Bối cảnh: khí quyển Trái Đất"), ("sunray", 12, 12, "Ánh sáng đi vào khí quyển"), ("molecules", 13, 17, "Phân tử khí nitơ, oxy làm tán xạ"), ("scatter", 18, 22, "Rayleigh: ánh xanh tán xạ mạnh"), ("person", 23, 25, "Kết quả: ánh xanh đến mắt từ mọi phía")]),
 ("scene-03-hoang-hon", 40.03, 65.44, [("eye", 26, 31, "Vì sao không phải màu tím"), ("sunset", 32, 37, "Hoàng hôn: còn lại cam và đỏ"), ("hills", 38, 39, "Kết thúc")]),
]
art = Path(sys.argv[2]); boxes = json.load(open(art / "boxes.json"))
from PIL import Image
for name, s0, s1, els in SCENES:
    W, H = Image.open(art / f"{name}.png").size
    bx = dict((e, b) for e, b in boxes[name])
    elements = []
    for k, (eid, c0, c1, role) in enumerate(els, 1):
        x, y, w, h = bx[eid]; pad = 24
        x0, y0 = max(0, x - pad), max(0, y - pad); x1, y1 = min(W, x + w + pad), min(H, y + h + pad)
        start = (cues[c0 - 1][0] - s0) / TEMPO; span = (cues[c1 - 1][1] - cues[c0 - 1][0]) / TEMPO
        elements.append({"id": eid, "label": eid, "sequence": k, "narrativeRole": role,
            "subtitle": " ".join(c[2] for c in cues[c0 - 1:c1]), "type": "object",
            "region": {"x": x0, "y": y0, "width": x1 - x0, "height": y1 - y0},
            "reveal": {"direction": "left_to_right", "startMs": round(start * 1000), "durationMs": round(max(800, span * 0.9) * 1000) if False else round(max(0.8, span * 0.9) * 1000),
                       "maskPaddingPx": 12, "protectedRegions": []},
            "handPath": {"start": [x0, y0], "end": [x1, y1], "easing": "easeInOut"}})
    ann = {"sceneId": name[:8], "canvas": {"width": W, "height": H}, "storyBasis": els[0][3],
           "sceneDurationMs": round((s1 - s0) / TEMPO * 1000), "elements": elements}
    json.dump(ann, open(art / f"{name}.annotation.json", "w"), ensure_ascii=False, indent=1)
    last = elements[-1]["reveal"]; print(name, ann["sceneDurationMs"], "hold ms:", ann["sceneDurationMs"] - last["startMs"] - last["durationMs"])
# retimed SRT for the 1.1x voice
def ts(x):
    ms = round(x * 1000); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000); return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
Path(sys.argv[3]).write_text("".join(f"{i}\n{ts(a/TEMPO)} --> {ts(b/TEMPO)}\n{x}\n\n" for i, (a, b, x) in enumerate(cues, 1)), encoding="utf-8")
