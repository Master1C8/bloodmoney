"""Select the pinned font and renderer for a shaped-script game build."""

import hashlib
import json


SHAPED_PLUGIN = "BLOODMONEYShaped"
SHAPED_SCRIPTS = {
    "ar": ("Arabic", "rtl"),
    "fa": ("Arabic", "rtl"),
    "he": ("Hebrew", "rtl"),
    "hi": ("Devanagari", "ltr"),
    "th": ("Thai", "ltr"),
}


def shaped_resources(root, locale, font_css):
    if locale not in SHAPED_SCRIPTS:
        raise ValueError(f"No shaped-script renderer is configured for {locale}")
    script, direction = SHAPED_SCRIPTS[locale]
    renderer = root / "renderers"
    manifest = json.loads((renderer / "shaping-fonts.json").read_bytes())
    records = manifest["scripts"][script]
    resources = {}
    for kind, expected_name in (
        ("font", f"NotoSans{script}.ttf"),
        ("license", f"NotoSans{script}-OFL.txt"),
    ):
        record = records[kind]
        if record["file"] != expected_name:
            raise ValueError(f"Unexpected shaped {kind} filename for {locale}")
        asset = root / manifest["directory"] / expected_name
        payload = asset.read_bytes()
        if hashlib.sha256(payload).hexdigest() != record["sha256"]:
            raise ValueError(f"Unexpected shaped font input: {asset}")
        resources[f"www/fonts/{expected_name}"] = payload

    if font_css.count(b'url("Comic Kids.ttf")') != 1:
        raise ValueError("Unexpected GameFont stylesheet")
    font = records["font"]["file"]
    binding = (
        '\n\n@font-face {\n'
        '    font-family: BLOODMONEYShapedFont;\n'
        f'    src: url("{font}");\n'
        '}\n'
    ).encode("ascii")
    resources["www/fonts/gamefont.css"] = font_css + binding
    resources[f"www/js/plugins/{SHAPED_PLUGIN}.js"] = (renderer / "shaped-install.js").read_bytes()
    for name in ("shaped-lines.js", "shaped-message.js"):
        resources[f"www/js/localization/{name}"] = (renderer / name).read_bytes()
    return resources, {"Locale": locale, "Script": script, "Direction": direction}
