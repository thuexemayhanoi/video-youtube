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


class CredentialTest(unittest.TestCase):
    def test_empty_vars_removed_and_no_fetch_with_key(self):
        import os
        from unittest import mock
        from ytstudio import writer
        env = {"ANTHROPIC_API_KEY": "", "ANTHROPIC_WORKSPACE_ID": " ", "ANTHROPIC_FEDERATION_RULE_ID": ""}
        with mock.patch.dict(os.environ, env, clear=False), \
                mock.patch("urllib.request.urlopen", side_effect=AssertionError("no fetch")):
            os.environ.pop("CLAUDE_API_KEY", None)
            writer.prepare_credentials()
            for k in env:
                self.assertNotIn(k, os.environ)

    def test_claude_api_key_fallback(self):
        import os
        from unittest import mock
        from ytstudio import writer
        with mock.patch.dict(os.environ, {"CLAUDE_API_KEY": " sk-test "}, clear=False), \
                mock.patch("urllib.request.urlopen", side_effect=AssertionError("no fetch")):
            os.environ.pop("ANTHROPIC_API_KEY", None)
            writer.prepare_credentials()
            self.assertEqual(os.environ["ANTHROPIC_API_KEY"], "sk-test")
        with mock.patch.dict(os.environ, {"CLAUDE_API_KEY": "sk-b", "ANTHROPIC_API_KEY": "sk-a"}, clear=False):
            writer.prepare_credentials()
            self.assertEqual(os.environ["ANTHROPIC_API_KEY"], "sk-a")

    def test_wif_fetches_fresh_token(self):
        import io, json, os, tempfile
        from unittest import mock
        from ytstudio import writer
        tok = os.path.join(tempfile.mkdtemp(), "jwt")
        env = {"ACTIONS_ID_TOKEN_REQUEST_URL": "https://example.invalid/t?v=1",
               "ACTIONS_ID_TOKEN_REQUEST_TOKEN": "bearer", "ANTHROPIC_FEDERATION_RULE_ID": "fdrl_x",
               "ANTHROPIC_IDENTITY_TOKEN_FILE": tok}
        seen = {}

        def fake_open(req, timeout=0):
            seen["url"] = req.full_url
            return io.BytesIO(json.dumps({"value": "jwt-123"}).encode())
        with mock.patch.dict(os.environ, env, clear=False), mock.patch("urllib.request.urlopen", fake_open):
            os.environ.pop("ANTHROPIC_API_KEY", None)
            os.environ.pop("CLAUDE_API_KEY", None)
            writer.prepare_credentials()
        self.assertIn("&audience=https://api.anthropic.com", seen["url"])
        self.assertEqual(open(tok).read(), "jwt-123")
