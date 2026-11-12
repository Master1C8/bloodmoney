"""Verify an actual packaged engine against the pinned itch.io release."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent


def check(engine, archive, workspace, crossover=None):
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

            def call(action, *args, error=None, folder=None):
                folder = folder or game
                if crossover:
                    status = Path(tmp) / "status.txt"
                    status.unlink(missing_ok=True)
                    result = subprocess.run([str(crossover), "--bottle", "BLOODMONEY",
                                             "--cx-app", windows(engine), action, windows(folder),
                                             *args, "--status", windows(status)],
                                            capture_output=True, timeout=90)
                    output = status.read_text() if status.exists() else result.stderr.decode(errors="replace")
                else:
                    result = subprocess.run([str(engine), action, str(folder), *args],
                                            capture_output=True, text=True, timeout=20)
                    output = result.stdout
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

            if not crossover:
                assert call("inspect", folder=game.parent).splitlines()[1] == "en"
            else:
                # Install calls exercise the Windows GUI helper's status-file protocol.
                call("install", "en", folder=game.parent)
            verify("en")
            call("install", "ru")
            verify("ru")
            snapshot = {path: (game / path).stat().st_mtime_ns for path in originals if expected("ru", path)}
            call("install", "ru")
            assert snapshot == {path: (game / path).stat().st_mtime_ns for path in snapshot}

            # Simulate interruption after the journal and the first atomic replacement.
            changed = next(path for path in originals if locales["ar"].get(path) and expected("ru", path))
            state.write_text(json.dumps({"Active": "ru", "Pending": "ar"}))
            (game / changed).write_bytes(payload.read(locales["ar"][changed]))
            call("install", "ru")
            verify("ru")
            assert json.loads(state.read_text()) == {"Active": "ru", "Pending": ""}

            target = game / changed
            good = target.read_bytes()
            target.write_bytes(b"User modification")
            call("install", "ar", error="Unexpected game file")
            assert target.read_bytes() == b"User modification"
            target.write_bytes(good)
            verify("ru")

            # Verify every target from a different active locale, then restore stock.
            order = ["ar", "ja", "es"] + sorted(locales.keys() - {"en", "ar", "ja", "es"})
            if crossover:
                order = order[:3]  # Native macOS covers the complete locale matrix.
            for locale in order + ["en"]:
                call("install", locale)
                verify(locale)
            print(f"Verified {len(order)} locale switches, restore, retry, recovery, and conflict protection")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("engine", type=Path)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--crossover", type=Path)
    args = parser.parse_args()
    check(args.engine.resolve(), args.archive.resolve(), HERE.parent / "dist", args.crossover)
