#!/usr/bin/env python3
"""Nghiên cứu + viết kịch bản phim dài qua Claude API (có trần ngân sách).  python3 gen.py KA01 KA02 ...  (mặc định cả 30, 5 luồng)
hoso/KAxx.md  = hồ sơ dữ kiện có nguồn (Sonnet 5.5 + web search);  kichban/KAxx.json = kịch bản (Sonnet 5.5, sau đó tác nhân biên tập)."""
import json, os, sys, re, time, pathlib, threading, concurrent.futures as cf
sys.path.insert(0, '/home/user/claude_budget'); import budget_client as B, anthropic
HERE = pathlib.Path(__file__).resolve().parent; PL = HERE.parent; CAP = float(os.environ.get('CAP', '28.5'))
C = anthropic.Anthropic(api_key=os.environ['CLAUDE_API_KEY'], max_retries=4, timeout=900); LOCK = threading.Lock(); RES = [0.0]
def call(tag, model, max_tokens, reserve, **kw):
    with LOCK:
        if B.spent() + RES[0] + reserve > CAP: raise RuntimeError(f'Chạm trần {CAP}$ (đã tiêu {B.spent():.2f})')
        RES[0] += reserve
    try:
        msgs = kw.pop('messages'); txt = ''; total = 0
        for _ in range(4):
            with C.messages.stream(model=model, max_tokens=max_tokens, messages=msgs, **kw) as s: r = s.get_final_message()
            u = r.usage; ws = getattr(getattr(u, 'server_tool_use', None), 'web_search_requests', 0) or 0
            usd = B.cost_of(model, u) + ws * .01; total += usd
            with LOCK, B.LEDGER.open('a') as f: f.write(json.dumps({'t': time.strftime('%F %T'), 'model': model, 'in': u.input_tokens, 'out': u.output_tokens, 'search': ws, 'usd': round(usd, 6), 'stop': r.stop_reason, 'tag': tag}) + '\n')
            txt += ''.join(b.text for b in r.content if b.type == 'text')
            if r.stop_reason != 'pause_turn': break
            msgs = msgs + [{'role': 'assistant', 'content': r.content}]
        print(f'[{tag}] {model} +${total:.3f} · tổng ${B.spent():.2f} · {r.stop_reason}', flush=True)
        if r.stop_reason not in ('end_turn', 'pause_turn'): raise RuntimeError(f'{tag} dừng: {r.stop_reason}')
        return txt
    finally:
        with LOCK: RES[0] -= reserve
M = json.load(open(PL / 'matrix-30-vu-an.json')); MAP = json.load(open(PL / 'asset-bible-320/ASSET_VIDEO_MAPPING.json'))
import csv; ROWS = {r['ID']: r for r in csv.DictReader(open(PL / 'matrix-30-vu-an.csv', encoding='utf-8-sig'))}
AS = {a['id']: a for a in json.load(open(PL / 'asset-bible-320/ASSET_BIBLE_320.json'))['assets']}

RS = """Bạn là người kiểm chứng dữ kiện cho kênh phim tài liệu. Dùng web_search để tra vụ án, rồi viết HỒ SƠ DỮ KIỆN bằng tiếng Việt, tối đa 1.300 từ, dạng gạch đầu dòng:
1. Dòng thời gian (ngày, giờ, nơi chốn chính xác). 2. Nhân vật có vai trò công khai. 3. Manh mối/vật chứng. 4. Điều tra và nghi phạm (ghi rõ: bị nghi, bị buộc tội, trắng án, chưa từng bị kết tội). 5. Các giả thuyết, bằng chứng ủng hộ và phản bác. 6. Trạng thái mới nhất. 7. Điều hay bị kể sai / truyền thuyết. 8. Toạ độ địa điểm chính (lat, lon).
Mỗi ý quan trọng kèm nguồn [n]; cuối cùng là danh sách nguồn: [n] tên trang, tiêu đề, URL. Chỉ ghi điều nguồn có nói; chỗ các nguồn mâu thuẫn thì nói rõ. Không bịa. Bắt đầu thẳng vào hồ sơ, không mở lời."""
def research(k):
    p = HERE / f'hoso/{k}.md'
    if p.exists(): return p.read_text()
    r = ROWS[k]; t = call(k + ':tra', 'claude-sonnet-5-5', 16000, .45, system=RS, output_config={'effort': 'low'},
        tools=[{'type': 'web_search_20250305', 'name': 'web_search', 'max_uses': 5}],
        messages=[{'role': 'user', 'content': f"Vụ án: {json.dumps(r, ensure_ascii=False)}\nKiểm tra lại cả các thông tin trong dòng này, đặc biệt cột trạng thái."}])
    p.write_text(t); return t

WS = """Bạn là biên kịch phim tài liệu bí ẩn tiếng Việt, viết như người kể chuyện giỏi: câu gọn, nhịp tăng dần, chi tiết cụ thể, không sáo rỗng, không giật gân rẻ tiền.
Viết kịch bản lời dẫn một phim dài 8–10 phút: TỔNG ít nhất 1.900 từ (đếm theo khoảng trắng), chia 8 chương, MỖI chương 9–10 nhịp ("beats"), tổng 72–80 nhịp. Mỗi nhịp 22–32 từ, 1–2 câu trọn ý (đừng viết nhịp dưới 20 từ, trừ câu nhấn), là một cảnh hình.
Quy tắc nội dung: chỉ dùng dữ kiện trong HỒ SƠ; chỗ chưa chắc phải nói là chưa chắc; phân biệt sự thật với truyền thuyết. Không kết tội ai chưa bị toà kết án; người đã trắng án phải nói rõ là trắng án. Không mô tả thương tích, thi thể chi tiết hay cách gây án; tôn trọng nạn nhân. Không bịa lời thoại hay cảm xúc nội tâm của người thật.
Cấu trúc: mở bằng cảnh gây tò mò nhất (không chào hỏi) → bối cảnh → diễn biến → manh mối → điều tra → các giả thuyết (ủng hộ/phản bác) → trạng thái hiện nay → kết bằng câu hỏi mở và một lời mời xem tập sau thật ngắn (không nêu tên tập).
Chữ đọc: viết số năm bằng chữ số, đơn vị viết đủ chữ, tránh viết tắt, tránh ngoặc đơn, tránh dấu gạch ngang dài, không dùng ký hiệu.
Hình cho mỗi nhịp, trường "v":
 - {"a":["ID"]} hoặc {"a":["ID1","ID2"]}: mã tài sản 3D trong danh sách cho sẵn, đúng với lời đọc. Dùng 2 mã khi nhịp dài trên 22 từ. Đổi mã liên tục, không dùng một mã ở hai nhịp liền nhau, một mã tối đa 4 lần; ưu tiên BC (bối cảnh), HC (hoạt cảnh), PT, DC; NV chỉ khi nói đến người đó, tối đa 6 lần cả phim.
 - {"card":"fact","big":"tối đa 14 ký tự","small":"tối đa 60 ký tự"}: con số/mốc quan trọng
 - {"card":"name","big":"tên người/nơi","small":"vai trò, tối đa 60 ký tự"}
 - {"card":"quote","text":"trích dẫn CÓ THẬT trong hồ sơ, tối đa 160 ký tự","by":"nguồn"}
 - {"card":"timeline","items":[["mốc","sự kiện tối đa 42 ký tự"],...3–5 mục]}
 - {"card":"list","title":"...","items":["tối đa 48 ký tự",...3–5 mục]}
 - {"card":"map","title":"...","points":[["tên",lat,lon],...1–5 điểm]}
 Dùng 14–18 thẻ (card) cả phim, gồm ít nhất 2 map, 2 timeline, 2 list; không quá 2 thẻ liền nhau.
Không cần đếm từ chính xác, đừng nháp nhiều. Trả về DUY NHẤT một JSON hợp lệ, viết gọn trên ít dòng:
{"id","ten_phim","chuong":[{"ten":"tối đa 40 ký tự","nhac":"mã NH","am":["mã AT", tối đa 2],"beats":[{"t":"lời đọc","v":{...}}]}],
"phien_am":{"tên riêng nước ngoài xuất hiện trong lời đọc":"cách đọc bằng âm tiết tiếng Việt, cách nhau bằng dấu cách"},
"seo":{"tieu_de":"tối đa 70 ký tự, hấp dẫn, đúng sự thật","mo_ta":"900–1500 ký tự, 2 câu đầu chứa từ khoá chính, tóm tắt, không có timestamp","tu_khoa":[15–20],"hashtag":[6–10, có dấu #],"tu_khoa_chinh":"...","slug":"..."},
"thumb":{"asset":"mã BC/DC/PT hợp nhất để làm nền","chu_lon":"2–4 từ, tối đa 18 ký tự, IN HOA","chu_nho":"tối đa 28 ký tự"},
"nguon":[{"ten":"...","url":"..."}]}"""
def script(k):
    p = HERE / f'kichban/{k}.json'
    if p.exists(): return
    h = research(k); r = ROWS[k]; hm = MAP[k]['theo_hang_muc']
    al = '\n'.join(f"{i}: {AS[i]['ten']} — {AS[i]['mo_ta'][:110]}" for c in ('BC', 'HC', 'PT', 'DC', 'NV', 'FX', 'NH', 'AT') for i in hm.get(c, []) if i not in ('FX003', 'FX017'))
    t = call(k + ':viet', 'claude-sonnet-5-5', 32000, .35, system=[{'type': 'text', 'text': WS, 'cache_control': {'type': 'ephemeral'}}], output_config={'effort': 'low'},
        messages=[{'role': 'user', 'content': f"MATRIX: {json.dumps(r, ensure_ascii=False)}\n\nTÀI SẢN ĐƯỢC DÙNG:\n{al}\n\nHỒ SƠ:\n{h}"}])
    s = t[t.index('{'):t.rindex('}') + 1]
    try: d = json.loads(s)
    except Exception: (HERE / f'kichban/{k}.loi.txt').write_text(t); raise
    for c in d['chuong']: c['beats'] = [b for b in c['beats'] if b.get('t') and b.get('v')]
    p.write_text(json.dumps(d, ensure_ascii=False, indent=1))
    n = sum(len(b['t'].split()) for c in d['chuong'] for b in c['beats']); print(f"   {k}: {n} từ, {sum(len(c['beats']) for c in d['chuong'])} nhịp", flush=True)
if __name__ == '__main__':
    ks = sys.argv[1:] or sorted(ROWS)
    with cf.ThreadPoolExecutor(5) as ex:
        fs = {ex.submit(script, k): k for k in ks}
        for f in cf.as_completed(fs):
            if f.exception(): print('LỖI', fs[f], repr(f.exception())[:400], flush=True)
