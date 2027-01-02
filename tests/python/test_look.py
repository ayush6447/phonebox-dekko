"""A look of somebody's own: one file next to config.json. Whoever has none gets the very same pages as before."""
import re
import tempfile
import unittest
from pathlib import Path

from helpers import CONFIG, ROOT
from test_pages import NEW_CSS, SLOW_CSS

from dekko import config, icons, look, pages

LOOKS = sorted((ROOT / "examples/looks").glob("*.css"))


class Look(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)

    def read(self, text):
        (self.folder / "look.css").write_text(text, encoding="utf-8")
        return look.read(self.folder)

    def build(self, **more):
        chosen = config.check({**CONFIG, "tasks": {"enabled": True}, "agents": {"enabled": True}, "stopwatch": {"enabled": True}})
        return pages.build_pages(chosen, icons.pictures(chosen), **more)

    def test_without_one_nothing_changes(self):
        self.assertEqual(look.read(self.folder), "")
        plain = self.build()
        self.assertEqual(self.build(look=look.read(self.folder)), plain)
        for name, page in plain.items():
            self.assertNotIn('id="look"', page, name)

    def test_it_comes_last_and_once(self):
        mine = self.read("/* a note */\n:root { --radius: 0; }\n")
        self.assertEqual(mine, ":root { --radius: 0; }")
        plain = self.build()
        for name, page in self.build(look=mine).items():
            self.assertEqual(page.count("--radius: 0;"), 1, f"{name}: the pages inside it take it from there")
            self.assertLess(page.index("--radius: .46rem"), page.index("--radius: 0;"), name)
            self.assertEqual(page.replace(f'<style id="look">\n{mine}\n</style>\n', ""), plain[name], f"{name}: and nothing else is different")

    def test_it_asks_nobody_on_the_internet(self):
        for wrong in ("@import 'https://example.com/a.css';", "i { background: url(https://example.com/a.png) }", "i { background: url( '//example.com/a.png' ) }", "i { background: URL(a.png) }",
                      "i { background: \\75rl(https://example.com/a.png) }", "i { background: u/**/rl(x) } @IMPORT 'a';", "i { background: image-set('https://example.com/a.png' 1x) }", "i { background: src('https://example.com/a') }"):
            with self.assertRaises(config.ConfigError, msg=wrong) as said:
                self.read(wrong)
            self.assertIn("look.css", str(said.exception))
        self.assertIn("url(data:image/png;base64,AAAA)", self.read("i { background: url(data:image/png;base64,AAAA) }"))

    def test_it_stays_a_style(self):
        for wrong in ("</style><script>alert(1)</script>", "<!-- i {} -->", "i { content: '</STYLE>' }"):
            with self.assertRaises(config.ConfigError, msg=wrong):
                self.read(wrong)
        (self.folder / "look.css").write_bytes(b"\xff\xfe i {}")
        self.assertRaises(config.ConfigError, look.read, self.folder)
        with self.assertRaises(config.ConfigError) as said:
            self.read("i { color: red }" * 5000)
        self.assertIn("KB", str(said.exception))

    def test_the_looks_that_come_along(self):
        self.assertIn("glass.css", [path.name for path in LOOKS])
        listed = (ROOT / "docs/LOOKS.md").read_text(encoding="utf-8")
        for path in LOOKS:
            text = self.read(path.read_text(encoding="utf-8"))
            self.assertIn(f"examples/looks/{path.name}", listed, "it is on the list")
            self.assertIsNone(re.search(NEW_CSS, text), f"{path.name}: an old phone does not know this")
            self.assertIsNone(re.search(SLOW_CSS, text), f"{path.name}: masks and live blurs drop frames on old phones")
            self.assertLess(len(text), 8000, path.name)
            self.assertRegex(path.read_text(encoding="utf-8"), r"^/\* .*by \S+", "says whose it is")
