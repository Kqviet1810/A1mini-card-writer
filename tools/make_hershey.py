#!/usr/bin/env python3
"""Tạo vendor/hershey.json từ các file SVG font của gói npm "hersheytext".

  npm pack hersheytext && tar xzf hersheytext-*.tgz
  python3 tools/make_hershey.py package/svg_fonts
"""
import html, json, re, sys
from pathlib import Path

FONTS = {  # khóa -> (file SVG, tên hiển thị)
    "scripts": ("HersheyScript1.svg", "Chữ múa nét đơn"),
    "futural": ("HersheySans1.svg", "Chữ in nét đơn"),
    "timesr": ("HersheySerifMed.svg", "Chữ có chân nét đơn"),
}
U = 31.5  # đơn vị SVG -> đơn vị Hershey (đỉnh chữ hoa = 21, đường cơ sở y = 22)


def num(v):
    v = round(v, 1)
    return int(v) if v == int(v) else v


def main(src):
    out = {}
    for key, (fn, name) in FONTS.items():
        svg = (Path(src) / fn).read_text(encoding="utf-8")
        glyphs = {}
        for m in re.finditer(r'<glyph\s+unicode="([^"]*)"[^>]*?horiz-adv-x="([\d.]+)"(?:[^>]*?\sd="([^"]*)")?', svg):
            ch = html.unescape(m.group(1))
            if len(ch) != 1 or not 32 <= ord(ch) <= 126:
                continue
            strokes = []
            for part in (m.group(3) or "").split("M")[1:]:
                nums = [float(n) for n in re.findall(r"-?\d+(?:\.\d+)?", part)]
                pts = [[num(nums[i] / U), num(22 - nums[i + 1] / U)] for i in range(0, len(nums) - 1, 2)]
                if len(pts) > 1:
                    strokes.append(pts)
            glyphs[ch] = [num(float(m.group(2)) / U), strokes]
        out[key] = {"name": name, "g": glyphs}
        print(key, len(glyphs), "ký tự")
    Path(__file__).resolve().parent.parent.joinpath("vendor/hershey.json").write_text(
        json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1])
