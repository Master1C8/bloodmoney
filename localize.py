#!/usr/bin/env python3
"""Build an isolated text patch for the pinned Windows release of BLOODMONEY!."""
import argparse
import copy
import hashlib
import json
from pathlib import Path
import re
import shutil
import sys
import tempfile
from zipfile import ZipFile

from renderers.cjk_package import CJK_PLUGIN, cjk_resources
from renderers.shaped_package import SHAPED_PLUGIN, shaped_resources

ROOT = Path(__file__).resolve().parent
ARCHIVE_SHA = "759466c3685fa2082d88a0a41e25db5afdbcedd25f8b10e1d07345ce98d8eba8"
ZIP_PREFIX = "Click Me/"
PLUGIN_FILE = "www/js/plugins.js"
BOOTH_PLUGIN_FILE = "www/js/plugins/MessageWindow.js"
FONT_CSS = "www/fonts/gamefont.css"
FONT_PROFILES = {
    "bundled-cyrillic": b"U+0400-045F, U+2026",
    "bundled-ukrainian": b"U+0400-045F, U+0490-0491, U+2026",
    "bundled-latin-extended": b"U+0100-017F",
    "bundled-hungarian": b"U+0100-017F, U+2026",
    "bundled-greek": b"U+0370-03FF, U+2026",
    "bundled-romanian": b"U+0100-017F, U+0218-021B, U+2026",
    "bundled-ellipsis": b"U+2026",
    "bundled-vietnamese": (
        b"U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, "
        b"U+01A0-01A1, U+01AF-01B0, U+1EA0-1EF9, U+2026"
    ),
}
BUNDLED_FONT_BINDING = (
    b'\n\n@font-face {\n'
    b'    font-family: GameFont;\n'
    b'    src: url("mplus-1m-regular.ttf");\n'
    b'    unicode-range: %s;\n'
    b'}\n'
)
PLUGIN_HEADER = re.compile(r"\A(//[^\r\n]*[\r\n]+)*\s*var \$plugins\s*=\s*")
MAP = re.compile(r"www/data/Map\d{3}\.json\Z")
CONTROLS = re.compile(r"\\(?:Shake|[A-Za-z]+\[[^\]\r\n]*\]|[{}.!|><^$\\]|[A-Za-z]+)|<[^<>]+>|[\r\n]", re.I)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def stream_sha256(stream):
    result = hashlib.sha256()
    for chunk in iter(lambda: stream.read(1024 * 1024), b""):
        result.update(chunk)
    return result


def dump(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"))


def pairs(items):
    result = {}
    for key, value in items:
        require(key not in result, f"Duplicate key: {key}")
        result[key] = value
    return result


def parse(data):
    return json.loads(data, object_pairs_hook=pairs)


def options_decode(raw):
    text = raw.decode("utf-8-sig")
    header = PLUGIN_HEADER.match(text)
    require(header and text.rstrip().endswith(";"), "Unexpected plugins.js wrapper")
    plugins = parse(text[header.end():].rstrip()[:-1])
    matches = [p for p in plugins if p["name"] == "YEP_OptionsCore" and p["status"]]
    require(len(matches) == 1, "Expected one active YEP_OptionsCore plugin")
    params = matches[0]["parameters"]
    params["ExitHelpDesc"] = parse(params["ExitHelpDesc"])
    params["OptionsCategories"] = [parse(c) for c in parse(params["OptionsCategories"])]
    for cat in params["OptionsCategories"]:
        cat["HelpDesc"] = parse(cat["HelpDesc"])
        cat["OptionsList"] = [parse(o) for o in parse(cat["OptionsList"])]
        for opt in cat["OptionsList"]:
            opt["HelpDesc"] = parse(opt["HelpDesc"])
    return plugins, header.group()


def options_encode(plugins, header):
    plugins = copy.deepcopy(plugins)
    params = next(p["parameters"] for p in plugins if p["name"] == "YEP_OptionsCore" and p["status"])
    params["ExitHelpDesc"] = dump(params["ExitHelpDesc"])
    for cat in params["OptionsCategories"]:
        cat["HelpDesc"] = dump(cat["HelpDesc"])
        for opt in cat["OptionsList"]:
            opt["HelpDesc"] = dump(opt["HelpDesc"])
        cat["OptionsList"] = dump([dump(o) for o in cat["OptionsList"]])
    params["OptionsCategories"] = dump([dump(c) for c in params["OptionsCategories"]])
    return (header + dump(plugins) + ";\n").encode("utf-8")


def slots(name, obj):
    """Yield stable ID, text kind, and exact field path inside the decoded asset."""
    if name == PLUGIN_FILE:
        index, plugin = next((i, p) for i, p in enumerate(obj) if p["name"] == "YEP_OptionsCore" and p["status"])
        params = plugin["parameters"]
        base = (index, "parameters")
        yield "options/exit/Name", "option", base + ("ExitCommand",)
        yield "options/exit/HelpDesc", "option", base + ("ExitHelpDesc",)
        for ci, cat in enumerate(params["OptionsCategories"]):
            cat_path = base + ("OptionsCategories", ci)
            for key in ("Name", "HelpDesc"):
                if cat[key]:
                    yield f"options/category/{ci}/{key}", "option", cat_path + (key,)
            for oi, opt in enumerate(cat["OptionsList"]):
                if parse(opt["ShowHide"]).strip() != "show = true;":
                    continue  # Synch Monitor FPS needs an inactive plugin.
                for key in ("Name", "HelpDesc"):
                    if opt[key]:
                        yield f'options/{opt["Symbol"]}/{key}', "option", cat_path + ("OptionsList", oi, key)
        return

    stem = Path(name).stem
    for ei, ev in enumerate(obj["events"]):
        if ev is None:
            continue
        for pi, page in enumerate(ev["pages"]):
            for ci, command in enumerate(page["list"]):
                code = command["code"]
                if code not in (401, 405):
                    continue
                require(len(command["parameters"]) == 1 and isinstance(command["parameters"][0], str),
                        f"Unexpected message shape in {stem}")
                if command["parameters"][0].strip():
                    yield (f'{stem}/{ev["id"]}/{pi + 1}/{ci}',
                           "dialogue" if code == 401 else "scroll",
                           ("events", ei, "pages", pi, "list", ci, "parameters", 0))


def get(obj, path):
    for component in path:
        obj = obj[component]
    return obj


def set_value(obj, path, value):
    get(obj, path[:-1])[path[-1]] = value


def inventory(z):
    assets, rows = {}, {}
    for info in z.infolist():
        name = info.filename.removeprefix(ZIP_PREFIX)
        if not (MAP.fullmatch(name) or name == PLUGIN_FILE):
            continue
        raw = z.read(info)
        obj, header = options_decode(raw) if name == PLUGIN_FILE else (parse(raw), None)
        assets[name] = (raw, obj, header)
        for key, kind, path in slots(name, obj):
            require(key not in rows, f"Duplicate stable ID: {key}")
            rows[key] = {"asset": name, "kind": kind, "path": path, "source": get(obj, path)}
    require(bool(rows), "Empty source inventory")
    return assets, rows


def validate_controls(key, source, target):
    require(isinstance(target, str) and target.strip() and target != source, f"{key}: expected changed, nonempty text")
    require(not any(ord(c) < 32 and c not in "\r\n" for c in target), f"{key}: invalid control character")
    require(CONTROLS.findall(source) == CONTROLS.findall(target), f"{key}: engine controls changed")


def apply_pack(assets, rows, replacements):
    require(isinstance(replacements, dict), "Pack entries must be an object")
    changes = {}
    for key, replacement in replacements.items():
        require(key in rows, f"Unknown stable ID: {key}")
        row = rows[key]
        require(isinstance(replacement, dict) and set(replacement) == {"source", "target"}
                and replacement["source"] == row["source"], f"{key}: source mismatch")
        target = replacement["target"]
        validate_controls(key, row["source"], target)
        changes.setdefault(row["asset"], {})[row["path"]] = target

    result = {}
    for name, (raw, original, header) in assets.items():
        edits = changes.get(name)
        if not edits:
            continue
        updated = copy.deepcopy(original)
        for path, target in edits.items():
            set_value(updated, path, target)
        encoded = options_encode(updated, header) if header is not None else (dump(updated) + "\n").encode("utf-8")
        readback = options_decode(encoded)[0] if header is not None else parse(encoded)
        for path, target in edits.items():
            require(get(readback, path) == target, f"{name}: replacement mismatch at {path}")
            set_value(readback, path, get(original, path))
        # Undo only authorized edits. Every remaining decoded value must match.
        require(dump(readback) == dump(original), f"{name}: protected values changed")
        result[name] = encoded
    return result


def validate_pack(pack, locale, rows):
    base_fields = {"schema", "locale", "archiveSha256", "fontProfile", "entries"}
    require(isinstance(pack, dict) and type(pack.get("schema")) is int
            and pack["schema"] in (1, 2) and pack.get("locale") == locale
            and pack.get("archiveSha256") == ARCHIVE_SHA, "Locale pack metadata does not match this build")
    expected_fields = base_fields | ({"keep"} if pack["schema"] == 2 else set())
    require(set(pack) == expected_fields and isinstance(pack["entries"], dict), "Unexpected locale pack fields")
    if pack["schema"] == 2:
        keep = pack["keep"]
        require(isinstance(keep, dict), "Preserved slots must be an object")
        replacements = set(pack["entries"])
        require(not replacements.intersection(keep), "A slot cannot be both translated and preserved")
        covered = replacements.union(keep)
        require(covered == set(rows), f"Locale coverage mismatch: missing={sorted(set(rows) - covered)}, extra={sorted(covered - set(rows))}")
        for key, record in keep.items():
            require(isinstance(record, dict) and set(record) == {"source", "reason"}
                    and record["source"] == rows[key]["source"]
                    and isinstance(record["reason"], str) and record["reason"].strip(),
                    f"{key}: invalid preserved slot")


def members(z):
    result = {}
    for info in z.infolist():
        if info.is_dir() or not info.filename.startswith(ZIP_PREFIX):
            continue
        name = info.filename[len(ZIP_PREFIX):]
        require(name and "\\" not in name and all(p not in ("", ".", "..") for p in name.split("/")),
                f"Invalid archive path: {name!r}")
        require(not name.startswith("www/save/"), "Unexpected save data in source archive")
        require(name.casefold() not in result, f"Duplicate archive path: {name}")
        result[name.casefold()] = (name, info)
    require(bool(result), "No game files found")
    return list(result.values())


def build_members(z, patches):
    files = members(z)
    names = {name for name, _ in files}
    folded = {name.casefold() for name in names}
    for name in sorted(patches.keys() - names):
        require(name.startswith("www/") and "\\" not in name
                and all(part not in ("", ".", "..") for part in name.split("/")),
                f"Invalid added build path: {name!r}")
        require(name.casefold() not in folded, f"Duplicate build path: {name}")
        folded.add(name.casefold())
        files.append((name, None))
    return files


def verify(z, folder, patches):
    files = build_members(z, patches)
    require(folder.is_dir() and not folder.is_symlink(), f"Missing or invalid build: {folder}")
    for name, info in files:
        path = folder / name
        require(path.is_file() and not path.is_symlink() and path.resolve() == folder.resolve() / name,
                f"Invalid staged file: {name}")
        with path.open("rb") as f:
            actual = stream_sha256(f).digest()
        if name in patches:
            expected = hashlib.sha256(patches[name]).digest()
        else:
            with z.open(info) as f:
                expected = stream_sha256(f).digest()
        require(actual == expected, f"Build verification failed: {name}")
    return len(files)


def build_folder(locale, data, patches):
    key = hashlib.sha256(data)
    for name, payload in sorted(patches.items()):
        key.update(b"\0" + name.encode("utf-8") + b"\0" + hashlib.sha256(payload).digest())
    dist = ROOT / "dist"
    folder = dist / f"{locale}-{key.hexdigest()[:16]}"
    if folder.exists() or folder.is_symlink() or not patches:
        return folder

    # Earlier build names included the packer's source bytes. Reuse an exact
    # payload at its original location so its local saves and profile stay put.
    # The caller still verifies the complete archive before using the build.
    matches = []
    for candidate in dist.glob(f"{locale}-*"):
        if (not re.fullmatch(r"[0-9a-f]{16}", candidate.name[len(locale) + 1:])
                or not candidate.is_dir() or candidate.is_symlink()):
            continue
        if all((path := candidate / name).is_file() and not path.is_symlink()
               and path.resolve() == candidate.resolve() / name
               and path.read_bytes() == payload for name, payload in patches.items()):
            matches.append(candidate)
    require(len(matches) <= 1, f"Multiple matching builds for {locale}: {', '.join(str(p) for p in sorted(matches))}")
    return matches[0] if matches else folder


def build(z, folder, patches):
    require(not folder.exists(), f"Build already exists: {folder}; use verify")
    folder.parent.mkdir(exist_ok=True)
    require(not folder.parent.is_symlink(), "Build parent must not be a symlink")
    with tempfile.TemporaryDirectory(prefix=".staging-", dir=folder.parent) as tmp:
        stage = Path(tmp) / "game"
        for name, info in build_members(z, patches):
            dest = stage / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            if name in patches:
                dest.write_bytes(patches[name])
            else:
                with z.open(info) as src, dest.open("wb") as dst:
                    shutil.copyfileobj(src, dst)
        count = verify(z, stage, patches)
        require(not folder.exists(), f"Build already exists: {folder}")
        stage.rename(folder)
    return count


def booth_patch(z, patches):
    original = z.read(ZIP_PREFIX + BOOTH_PLUGIN_FILE)
    layout = (ROOT / "renderers/booth-message.js").read_bytes()
    patches[BOOTH_PLUGIN_FILE] = original + b"\n" + layout


def font_patches(z, patches, locale, profile):
    require(profile is None or profile in FONT_PROFILES or profile in ("noto-cjk", "noto-shaped"),
            "Unknown font profile")
    if profile is None:
        return
    font_css = z.read(ZIP_PREFIX + FONT_CSS)
    if profile in FONT_PROFILES:
        patches[FONT_CSS] = font_css + BUNDLED_FONT_BINDING % FONT_PROFILES[profile]
        return

    if profile == "noto-cjk":
        plugin = CJK_PLUGIN
        description = "CJK text wrapping for BLOODMONEY!"
        resources, parameters = cjk_resources(ROOT, locale, font_css), {}
    else:
        plugin = SHAPED_PLUGIN
        description = "Shaped text rendering for BLOODMONEY!"
        resources, parameters = shaped_resources(ROOT, locale, font_css)
    patches.update(resources)
    plugin_file = patches.get(PLUGIN_FILE)
    if plugin_file is None:
        plugin_file = z.read(ZIP_PREFIX + PLUGIN_FILE)
    plugins, header = options_decode(plugin_file)
    require(not any(p["name"].casefold() == plugin.casefold() for p in plugins),
            f"Existing plugin named {plugin}")
    plugins.append({
        "name": plugin, "status": True, "description": description, "parameters": parameters,
    })
    encoded = options_encode(plugins, header)
    require(options_decode(encoded)[0] == plugins, f"{plugin} configuration did not round-trip")
    patches[PLUGIN_FILE] = encoded


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("command", choices=("inventory", "build", "verify"))
    cli.add_argument("--archive", type=Path, required=True)
    cli.add_argument("--locale")
    args = cli.parse_args()
    if args.command == "inventory":
        require(args.locale is None, "Source inventory is locale-independent")
    else:
        require(args.locale and re.fullmatch(r"[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?", args.locale),
                "An explicit locale pack is required")
    with args.archive.open("rb") as stream:
        require(stream_sha256(stream).hexdigest() == ARCHIVE_SHA,
                "Archive is not the supported BLOODMONEY! Windows build")
        stream.seek(0)
        with ZipFile(stream) as z:
            assets, rows = inventory(z)
            if args.command == "inventory":
                print(json.dumps(rows, ensure_ascii=False, indent=2))
                return
            data = (ROOT / "locales" / (args.locale + ".json")).read_bytes()
            pack = parse(data)
            validate_pack(pack, args.locale, rows)
            patches = apply_pack(assets, rows, pack["entries"])
            font_patches(z, patches, args.locale, pack["fontProfile"])
            booth_patch(z, patches)
            folder = build_folder(args.locale, data, patches)
            count = (build if args.command == "build" else verify)(z, folder, patches)
            print(f"{args.locale}: {len(pack['entries'])} translated slots, {len(pack.get('keep', {}))} preserved slots, "
                  f"{len(patches)} changed files, {count} verified game files",
                  file=sys.stderr)
            print(folder)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError) as error:
        sys.exit(str(error))
