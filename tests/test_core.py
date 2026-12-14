import unittest

from ytstudio.config import fonts_for, lang_key, load_channel
from ytstudio.render import chapters, cues_for, split_caption, ts
from ytstudio.sources import wp_post_to_script

POST = {
    "id": 42, "slug": "bai-mau", "link": "https://example.com/bai-mau/",
    "title": {"rendered": "Ti&ecirc;u &#273;&#7873; b&agrave;i"},
    "excerpt": {"rendered": "<p>Tóm tắt.</p>"},
    "content": {"rendered": (
        "<h2>Mục lục</h2><p>bỏ</p>"
        "<h2>Phần một</h2><p>Câu một. Câu hai.</p><p>Câu ba.</p><img src='https://x/a.jpg'>"
        "<h2>Phần <b>hai</b></h2><p>Nội dung hai!</p>"
        "<h2>Câu hỏi thường gặp</h2><p>bỏ</p>")},
    "_embedded": {"wp:featuredmedia": [{"source_url": "https://x/f.jpg"}]},
}


class TestSources(unittest.TestCase):
    def test_wordpress_to_script(self):
        s = wp_post_to_script(POST, "ex")
        self.assertEqual(s["title"], "Tiêu đề bài")
        self.assertEqual(s["status"], "draft")
        self.assertEqual([x["heading"] for x in s["scenes"]], ["Tiêu đề bài", "Phần một", "Phần hai"])
        self.assertEqual(s["scenes"][1]["image"], "https://x/a.jpg")
        self.assertEqual(s["scenes"][2]["image"], "https://x/f.jpg")
        self.assertEqual(s["scenes"][1]["narration"], "Phần một. Câu một. Câu hai. Câu ba.")


class TestCaptions(unittest.TestCase):
    def test_split_respects_maxlen(self):
        text = "Bước một, hệ thống kéo dữ liệu từ WordPress, RSS hoặc một API JSON bất kỳ, rồi chuyển thành kịch bản."
        for ln in split_caption(text, False, 26):
            self.assertLessEqual(len(ln), 26)
        self.assertEqual(" ".join(split_caption(text, False, 26)), text)

    def test_cjk(self):
        parts = split_caption("これはJSONの台本から自動で作成したデモ動画です。", True, 13)
        self.assertEqual("".join(parts), "これはJSONの台本から自動で作成したデモ動画です。")
        self.assertTrue(all(len(p) <= 13 for p in parts))

    def test_cues_cover_span(self):
        cues = cues_for("Một hai ba. Bốn năm sáu bảy tám.", 0.5, 3.0, False, 12)
        self.assertAlmostEqual(cues[0][0], 0.5)
        self.assertAlmostEqual(cues[-1][1], 3.5)
        self.assertEqual(ts(3725.5), "01:02:05,500")


class TestChannel(unittest.TestCase):
    def test_lang_keys(self):
        self.assertEqual(lang_key("ja"), "cjk")
        self.assertEqual(lang_key("vi"), "default")
        self.assertEqual(lang_key("ur"), "ar")

    def test_load_and_fonts(self):
        ch = load_channel("demo-vi")
        self.assertEqual(ch["language"], "vi")
        self.assertIn("burn_short", ch["subtitles"])
        f = fonts_for("vi", ch)
        self.assertTrue(f["bold"][0].endswith((".ttf", ".ttc")))

    def test_chapters_rules(self):
        sc = [{"_kind": "title", "heading": "Intro", "_dur": 12}] + \
             [{"_kind": "content", "chapter": True, "heading": f"P{i}", "_dur": 12} for i in range(3)]
        self.assertEqual(chapters(sc).splitlines()[0], "00:00 Intro")
        self.assertEqual(len(chapters(sc).splitlines()), 4)
        self.assertEqual(chapters([{**s, "_dur": 4} for s in sc]), "")  # < 10s/chương -> bỏ


if __name__ == "__main__":
    unittest.main()


class ShortSecondsTest(__import__("unittest").TestCase):
    def test_short_seconds_override(self):
        from ytstudio.writer import _length_guide
        self.assertIn("45-55 seconds", _length_guide("short", 1, "vi", "45-55"))
        self.assertIn("35-55 seconds", _length_guide("short", 1, "vi", "bad"))
