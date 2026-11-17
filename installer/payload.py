"""Generate the offline installer payload from the existing verified packer."""
import argparse
import hashlib
import json
from pathlib import Path
import sys
from zipfile import ZIP_DEFLATED, ZipFile

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import localize


def digest(data):
    return hashlib.sha256(data).hexdigest()


def generate(archive, build):
    languages = dict(line.split("\t") for line in (HERE / "languages.tsv").read_text().splitlines())
    codes = {path.stem for path in (HERE.parent / "locales").glob("*.json")}
    localize.require(set(languages) == codes | {"en"} and len(codes) == 30, "Incomplete installer catalog")
    build.mkdir(parents=True, exist_ok=True)
    files = {}
    locales = {"en": {}}
    blobs = {}
    with archive.open("rb") as stream:
        localize.require(localize.stream_sha256(stream).hexdigest() == localize.ARCHIVE_SHA,
                         "Archive is not the supported BLOODMONEY! Windows build")
        stream.seek(0)
        with ZipFile(stream) as game:
            assets, rows = localize.inventory(game)
            members = dict(localize.members(game))
            identity = {
                name: digest(game.read(members[name]))
                for name in ("BLOODMONEY!.exe", "package.json", "www/js/rpg_core.js")
            }
            for code in sorted(codes):
                pack = localize.parse((HERE.parent / "locales" / (code + ".json")).read_bytes())
                localize.validate_pack(pack, code, rows)
                patches = localize.apply_pack(assets, rows, pack["entries"])
                localize.font_patches(game, patches, code, pack["fontProfile"])
                localize.booth_patch(game, patches)
                localize.build_members(game, patches)
                locale = {}
                for path, data in sorted(patches.items()):
                    if path not in files:
                        if path in members:
                            original = game.read(members[path])
                            files[path] = digest(original)
                            blobs[files[path]] = original
                        else:
                            files[path] = ""
                    key = digest(data)
                    if key != files[path]:
                        blobs[key] = data
                        locale[path] = key
                locales[code] = locale
            package = localize.parse(game.read(members["package.json"]))
            icon = package["window"]["icon"]
            (build / "GameIcon.png").write_bytes(game.read(members[icon]))
            (build / "SidebarSource.png").write_bytes(game.read(members["www/img/pictures/Intro2.png"]))
    manifest = {"identity": identity, "original": files, "locales": locales}
    with ZipFile(HERE / "engine" / "payload.zip", "w", compression=ZIP_DEFLATED, compresslevel=9) as out:
        out.writestr("manifest.json", json.dumps(manifest, sort_keys=True))
        for key, data in sorted(blobs.items()):
            out.writestr(key, data)
    for variable, values in (("runtimeCodes", languages), ("languages", languages.values())):
        declarations = ",\n    ".join("L" + json.dumps(value, ensure_ascii=False) for value in values)
        with (build / "languages.h").open("w" if variable == "runtimeCodes" else "a") as header:
            header.write(f"static const wchar_t *const {variable}[] = {{\n    {declarations}\n}};\n")
    print(f"{len(codes)} localizations, {len(files)} managed paths, {len(blobs)} unique payload files")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("build", type=Path)
    args = parser.parse_args()
    generate(args.archive, args.build)
