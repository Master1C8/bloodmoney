"""Regression checks against the actual pinned archive, without starting the game."""
import copy
import os
from pathlib import Path
import unittest
from zipfile import ZipFile

import localize


class LocalizeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = Path(os.environ.get("BLOODMONEY_ARCHIVE", Path.home() / "Downloads/BLOODMONEY (1).zip"))
        with path.open("rb") as source:
            if localize.stream_sha256(source).hexdigest() != localize.ARCHIVE_SHA:
                raise AssertionError("Wrong fixture archive")
            source.seek(0)
            with ZipFile(source) as z:
                cls.assets, cls.rows = localize.inventory(z)
        cls.pack = localize.parse((localize.ROOT / "locales/ru.json").read_bytes())["entries"]

    def test_real_pilot_and_untouched_assets(self):
        patches = localize.apply_pack(self.assets, self.rows, self.pack)
        self.assertEqual(set(patches), {"www/data/Map002.json", "www/data/Map006.json", "www/js/plugins.js"})
        for key, pair in self.pack.items():
            row = self.rows[key]
            data = patches[row["asset"]]
            obj = (localize.options_decode(data)[0] if row["asset"] == localize.PLUGIN_FILE
                   else localize.parse(data))
            self.assertEqual(localize.get(obj, row["path"]), pair["target"])
        self.assertEqual(localize.apply_pack(self.assets, self.rows, {}), {})

    def test_unknown_id_and_stale_source_fail_before_packaging(self):
        key = "Map002/1/1/9"
        changes = copy.deepcopy(self.pack)
        changes[key]["source"] = changes[key]["target"]
        with self.assertRaisesRegex(ValueError, "source mismatch"):
            localize.apply_pack(self.assets, self.rows, changes)
        with self.assertRaisesRegex(ValueError, "Unknown stable ID"):
            localize.apply_pack(self.assets, self.rows, {"Map002/1/1/8": self.pack[key]})

    def test_color_icon_and_shake_controls(self):
        for old, good, bad in [
            (r"<br>\c[1]Start", r"<br>\c[1]Старт", r"<br>\c[2]Старт"),
            (r"\i[80]Volume", r"\i[80]Звук", r"\i[16]Звук"),
            (r"\ShakePlease\!", r"\ShakeПрошу\!", r"Прошу\!"),
        ]:
            localize.validate_controls("sample", old, good)
            with self.assertRaisesRegex(ValueError, "engine controls changed"):
                localize.validate_controls("sample", old, bad)

    def test_overlapping_replacements_use_the_exact_slot(self):
        key = "Map006/1/1/11"
        row = self.rows[key]
        original = row["source"]
        target = f"Test {original}"
        name = row["asset"]
        output = localize.apply_pack(self.assets, self.rows, {key: {"source": original, "target": target}})
        patched = localize.parse(output[name])
        self.assertEqual(localize.get(patched, row["path"]), target)
        fake_assets = dict(self.assets)
        fake_assets[name] = (output[name], patched, None)
        fake_rows = {**self.rows, key: {**row, "source": target}}
        reversed_output = localize.apply_pack(fake_assets, fake_rows, {key: {"source": target, "target": original}})
        self.assertEqual(localize.parse(reversed_output[name]), self.assets[name][1])

    def test_duplicate_pack_keys_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "Duplicate key"):
            localize.parse('{"entries": {"same": 1, "same": 2}}')


if __name__ == "__main__":
    unittest.main()
