"""Offline regression tests for the VieNeu branch of production-kit/install.sh."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest


class InstallerTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(prefix="VieNeu kit ")
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.kit = self.root / "production-kit"
        self.kit.mkdir()
        for filename in ("install.sh", "versions.lock"):
            shutil.copy(Path(__file__).resolve().parents[1] / filename, self.kit)
        self.skills = self.root / ".claude/skills"
        self.vendor = self.root / "vendor/vieneu-tts"

    def entry(self, folder, name="install.sh", code=0):
        script = folder / "scripts" / name
        script.parent.mkdir(parents=True, exist_ok=True)
        script.write_text(f'echo "$0" >> "$HOME/log"\nexit {code}\n')
        return script.resolve()

    def check_install(self, expected=None, code=0):
        proc = subprocess.run(["bash", self.kit / "install.sh", "vieneu"],
                              cwd=self.root.parent, capture_output=True, text=True,
                              env=dict(os.environ, HOME=str(self.root), VIDEO_KIT=str(self.root / "kit")))
        self.assertEqual(proc.returncode, code, proc.stderr)
        if expected:
            self.assertEqual([Path(x).resolve() for x in (self.root / "log").read_text().splitlines()], [expected])
        if code:
            self.assertNotIn("Done.", proc.stdout)

    def test_bundled(self):
        self.entry(self.skills / "vieneu-tts")
        self.check_install(self.entry(self.vendor))

    def test_new_before_legacy(self):
        self.entry(self.skills / "a/vieneu-tts", "setup.sh")
        self.check_install(self.entry(self.skills / "synced/skill dir/vieneu-tts"))

    def test_direct_and_legacy(self):
        self.check_install(self.entry(self.skills / "vieneu-tts", "setup.sh"))

    def test_missing(self):
        self.check_install(code=1)

    def test_propagate_failure(self):
        self.entry(self.skills / "vieneu-tts", "setup.sh")
        self.check_install(self.entry(self.vendor, code=17), code=17)


if __name__ == "__main__":
    unittest.main()
