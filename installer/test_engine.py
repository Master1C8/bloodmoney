"""Verify an actual packaged engine against the pinned itch.io release."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import time
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent


def check(engine, archive, workspace, crossover=None, legacy_greek_map=None):
    with ZipFile(HERE / "engine/payload.zip") as payload:
        manifest = json.loads(payload.read("manifest.json"))
        originals, locales = manifest["original"], manifest["locales"]
        def expected(locale, path):
            return locales[locale].get(path, originals[path])

        with tempfile.TemporaryDirectory(prefix="installer-fixture-", dir=workspace) as tmp:
            game = Path(tmp).resolve() / "Игры & BLOODMONEY" / "Click Me"
            state = game / ".vnrevival-bloodmoney" / "state.json"
            with ZipFile(archive) as source:
                for path, digest in (manifest["identity"] | originals).items():
                    if digest:
                        target = game / path
                        target.parent.mkdir(parents=True, exist_ok=True)
                        content = source.read("Click Me/" + path)
                        assert hashlib.sha256(content).hexdigest() == digest
                        target.write_bytes(content)
            keep = {
                game / "www/save/file1.rpgsave": b"Fixture save",
                game / "www/js/plugins/OtherMod.js": b"Fixture mod",
                game / "www/img/example.png": b"Fixture texture",
            }
            for target, data in keep.items():
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)

            def windows(path):
                return "Z:" + str(path).replace("/", "\\")

            def call(locale, *, error=None, folder=None):
                folder = folder or game
                status = Path(tmp) / "status.txt"
                status.unlink(missing_ok=True)
                command = [str(engine), "install", str(folder), locale, "--status", str(status)]
                if crossover:
                    command = [str(crossover), "--bottle", "BLOODMONEY", "--no-gui", "--cx-app",
                               windows(engine), "install", windows(folder), locale,
                               "--status", windows(status)]
                result = subprocess.run(command, capture_output=True, timeout=90)
                if crossover and result.returncode == 0:
                    deadline = time.monotonic() + 5
                    while not status.exists() and time.monotonic() < deadline:
                        time.sleep(0.05)
                output = (status.read_text(encoding="utf-8") if status.exists()
                          else result.stderr.decode(errors="replace"))
                if error:
                    assert output.startswith("ERROR\n") and error in output, output
                else:
                    assert result.returncode == 0 and output.startswith("SUCCESS\n"), output
                return output

            def verify(locale):
                for path in originals:
                    target = game / path
                    digest = expected(locale, path)
                    if digest:
                        assert hashlib.sha256(target.read_bytes()).hexdigest() == digest, (locale, path)
                    else:
                        assert not target.exists(), (locale, path)
                for target, data in keep.items():
                    assert target.read_bytes() == data, target

            call("en", folder=game.parent)
            verify("en")
            booth_plugin = "www/js/plugins/MessageWindow.js"
            booth_original = originals[booth_plugin]
            booth_backup = state.parent / ("original-" + booth_original)
            booth_file = game / booth_plugin
            call("ru")
            verify("ru")

            # The earlier release left this plugin at stock and had no backup for it.
            booth_file.write_bytes(payload.read(booth_original))
            booth_backup.unlink()
            call("ru")
            verify("ru")
            assert not booth_backup.exists()
            call("en")
            verify("en")

            call("ru")
            verify("ru")
            booth_file.write_bytes(payload.read(booth_original))
            booth_backup.unlink()
            state.write_text(json.dumps({"Active": "ru", "Pending": "ar"}))
            call("ru")
            verify("ru")
            assert json.loads(state.read_text()) == {"Active": "ru", "Pending": ""}
            booth_file.write_bytes(b"User modification")
            call("en", error="Unexpected game file")
            assert booth_file.read_bytes() == b"User modification"
            booth_file.write_bytes(payload.read(locales["ru"][booth_plugin]))
            call("en")
            verify("en")
            state.unlink()
            print("Verified upgrade and stock restore for the booth plugin, with interrupted recovery and conflict protection",
                  flush=True)

            if legacy_greek_map:
                legacy = legacy_greek_map.read_bytes()
                assert hashlib.sha256(legacy).hexdigest() == (
                    "6430bcfc89113cb51cbcb1043a714cebcfa81933e54e519ca5eae0d220c6e2a2")
                greek_map = game / "www/data/Map001.json"
                call("el")
                verify("el")
                assert json.loads(state.read_text()) == {"Active": "el", "Pending": ""}
                greek_map.write_bytes(legacy)
                call("el")
                verify("el")
                before = greek_map.stat().st_mtime_ns
                call("el")
                verify("el")
                assert greek_map.stat().st_mtime_ns == before

                # A previous standalone pack has the same game files and no receipt.
                greek_map.write_bytes(legacy)
                state.unlink()
                call("el")
                verify("el")

                # A retry must complete an upgrade that stopped after writing its journal.
                greek_map.write_bytes(legacy)
                state.write_text(json.dumps({"Active": "el", "Pending": "el"}))
                call("el")
                verify("el")
                assert json.loads(state.read_text()) == {"Active": "el", "Pending": ""}

                greek_map.write_bytes(legacy)
                call("en")
                verify("en")
                state.unlink()
                print("Verified upgrade, adoption, retry and restore of the previous Greek payload", flush=True)

            # Simulate the earlier standalone Russian pack without a receipt.
            assert not state.exists()
            for path, digest in locales["ru"].items():
                (game / path).write_bytes(payload.read(digest))
            verify("ru")
            previous = {path: (game / path).stat().st_mtime_ns for path in locales["ru"]}
            call("ru")
            assert json.loads(state.read_text()) == {"Active": "ru", "Pending": ""}
            assert previous == {path: (game / path).stat().st_mtime_ns for path in locales["ru"]}
            call("fr")
            verify("fr")
            call("en")
            verify("en")

            call("ru")
            verify("ru")
            snapshot = {path: (game / path).stat().st_mtime_ns for path in originals if expected("ru", path)}
            call("ru")
            assert snapshot == {path: (game / path).stat().st_mtime_ns for path in snapshot}

            # Simulate interruption after the journal and the first atomic replacement.
            changed = next(path for path in originals if locales["ar"].get(path) and expected("ru", path))
            state.write_text(json.dumps({"Active": "ru", "Pending": "ar"}))
            (game / changed).write_bytes(payload.read(locales["ar"][changed]))
            call("ru")
            verify("ru")
            assert json.loads(state.read_text()) == {"Active": "ru", "Pending": ""}

            target = game / changed
            good = target.read_bytes()
            target.write_bytes(b"User modification")
            call("ar", error="Unexpected game file")
            assert target.read_bytes() == b"User modification"
            target.write_bytes(good)
            verify("ru")

            # Verify every target from a different active locale, then restore stock.
            order = ["ar", "ja", "es"] + sorted(locales.keys() - {"en", "ar", "ja", "es"})
            for locale in order + ["en"]:
                call(locale)
                verify(locale)
            print(f"Verified {len(order)} locale switches, restore, retry, recovery, and conflict protection")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("engine", type=Path)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--crossover", type=Path)
    parser.add_argument("--legacy-greek-map", type=Path)
    args = parser.parse_args()
    check(args.engine.resolve(), args.archive.resolve(), HERE.parent / "dist", args.crossover, args.legacy_greek_map)
