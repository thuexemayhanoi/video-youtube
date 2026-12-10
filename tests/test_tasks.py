import json
import types
import unittest

from ytstudio.config import load_channel
from ytstudio.tasks import parse_issue_body, validate
from ytstudio.writer import SCHEMA, build_prompt, call_claude, to_scripts

FAKE = {"videos": [{"title": "Tiêu đề", "description": "Mô tả", "tags": ["a"], "scenes": [
    {"heading": "Hook", "text": "", "narration": "Mở đầu.", "label": "", "chapter": False, "image_query": "city"},
    {"heading": "Ý 1", "text": "Phụ", "narration": "Nội dung.", "label": "01", "chapter": True, "image_query": "x"},
]}]}


class _Stream:
    def __init__(self, msg):
        self.msg = msg

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False

    def get_final_message(self):
        return self.msg


class FakeClient:
    def __init__(self, stop="end_turn"):
        self.kwargs = None
        msg = types.SimpleNamespace(
            stop_reason=stop, stop_details=None, model="claude-opus-5-5",
            content=[types.SimpleNamespace(type="text", text=json.dumps(FAKE))],
            usage=types.SimpleNamespace(input_tokens=10, output_tokens=20))
        self.beta = types.SimpleNamespace(messages=types.SimpleNamespace(stream=self._stream))
        self._msg = msg

    def _stream(self, **kw):
        self.kwargs = kw
        return _Stream(self._msg)


ISSUE = """### Kênh

demo-vi

### Nhiệm vụ

Làm video về lịch sử cà phê

### Số video

2

### Định dạng

Shorts (9:16)

### Ngôn ngữ

_No response_

### Render

Chờ tôi duyệt kịch bản
"""


class TestTasks(unittest.TestCase):
    def test_issue_parse(self):
        t = validate(parse_issue_body(ISSUE))
        self.assertEqual(t["channel"], "demo-vi")
        self.assertEqual(t["count"], 2)
        self.assertEqual(t["format"], "short")
        self.assertFalse(t["render"])
        self.assertNotIn("language", t)

    def test_call_and_convert(self):
        fc = FakeClient()
        data, usage = call_claude("p", client=fc)
        self.assertEqual(fc.kwargs["model"], "claude-opus-5-5")
        self.assertEqual(fc.kwargs["output_config"]["format"]["schema"], SCHEMA)
        self.assertEqual(fc.kwargs["fallbacks"], "default")
        ch = load_channel("demo-vi")
        task = {"channel": "demo-vi", "brief": "b", "render": False, "format": "short"}
        self.assertIn("Shorts", build_prompt(task, ch))
        s = to_scripts(data, task, "t1", ch)[0]
        self.assertEqual(s["status"], "draft")
        self.assertTrue(s["id"].startswith("t1-01"))
        self.assertTrue(s["scenes"][0]["chapter"])
        self.assertNotIn("label", s["scenes"][0])
        self.assertEqual(s["scenes"][1]["label"], "01")

    def test_refusal(self):
        with self.assertRaises(RuntimeError):
            call_claude("p", client=FakeClient(stop="refusal"))


if __name__ == "__main__":
    unittest.main()
