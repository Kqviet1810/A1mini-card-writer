#!/usr/bin/env python3
"""Ghép mã nguồn, thư viện và font thành một file index.html chạy độc lập."""
import base64, io, json
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent
# tên font -> độ đậm dùng khi là font biến thiên
FONTS = {"DancingScript": 500, "GreatVibes": 400, "Charm": 400, "Charmonman": 400,
         "AlexBrush": 400, "Allura": 400, "PlayfairDisplay": 400}
# OFL: bản chỉnh sửa của font có "Reserved Font Name" phải đổi tên
RENAME = {"DancingScript": "TW Script", "PlayfairDisplay": "TW Serif"}


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def prepare(name, weight):
    """Gộp các nét chồng nhau để chế độ viền không vẽ đường thừa bên trong chữ."""
    font = TTFont(ROOT / "fonts" / f"{name}.ttf", recalcTimestamp=False)
    if "fvar" in font:
        font = instantiateVariableFont(font, {"wght": weight})
        font.recalcTimestamp = False
    removeOverlaps(font, removeHinting=True, ignoreErrors=True)
    if name in RENAME:
        new = RENAME[name]
        for rec in font["name"].names:
            if rec.nameID in (1, 3, 4, 6, 16, 18, 21, 25):
                rec.string = new.replace(" ", "") if rec.nameID in (6, 25) else new
    out = io.BytesIO()
    font.save(out)
    return base64.b64encode(out.getvalue()).decode()


def main():
    fonts = {name: prepare(name, weight) for name, weight in FONTS.items()}
    html = read("src/page.html")
    lib = read("vendor/opentype.min.js").replace("</script", "<\\/script")
    for mark, value in [("/*OPENTYPE*/", lib), ("/*FONTS*/", json.dumps(fonts)),
                        ("/*CORE*/", read("src/core.js")), ("/*APP*/", read("src/app.js"))]:
        assert mark in html, mark
        html = html.replace(mark, value, 1)
    (ROOT / "index.html").write_text(html, encoding="utf-8")
    print(f"index.html: {len(html) / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
