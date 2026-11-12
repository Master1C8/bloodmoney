"""Read pinned Noto CJK fonts and the renderer files for a local game build."""

import hashlib
import json
import re


CJK_PLUGIN = "BLOODMONEYCjk"
GAME_FONT_CSS = "www/fonts/gamefont.css"


def cjk_resources(root, locale, font_css):
    renderer = root / "renderers"
    manifest = json.loads((renderer / "cjk-fonts.json").read_bytes())
    if locale not in manifest["fonts"]:
        raise ValueError(f"No Noto CJK font is configured for {locale}")
    font = manifest["fonts"][locale]
    if not re.fullmatch(r"NotoSans(?:JP|KR|SC|TC)-Regular\.otf", font["file"]):
        raise ValueError(f"Unexpected CJK font filename for {locale}")

    def pinned_bytes(record):
        asset = root / manifest["directory"] / record["file"]
        payload = asset.read_bytes()
        if hashlib.sha256(payload).hexdigest() != record["sha256"]:
            raise ValueError(f"Unexpected CJK font input: {asset}")
        return payload

    original = b'url("Comic Kids.ttf")'
    if font_css.count(original) != 1:
        raise ValueError("Unexpected GameFont stylesheet")
    binding = f'url("{font["file"]}")'.encode("ascii")
    return {
        GAME_FONT_CSS: font_css.replace(original, binding),
        f'www/fonts/{font["file"]}': pinned_bytes(font),
        "www/fonts/Noto-CJK-OFL.txt": pinned_bytes(manifest["license"]),
        f"www/js/plugins/{CJK_PLUGIN}.js": (renderer / "cjk-install.js").read_bytes(),
        "www/js/localization/cjk-message.js": (renderer / "cjk-message.js").read_bytes(),
        "www/js/localization/cjk-lines.js": (renderer / "cjk-lines.js").read_bytes(),
    }
