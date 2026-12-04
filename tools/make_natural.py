#!/usr/bin/env python3
"""Tạo vendor/natural.json: chữ viết tay NÉT ĐƠN thật (open path) từ các font mã nguồn mở.

Nguồn (đều giấy phép SIL OFL 1.1, xem vendor/natural.LICENSE.txt):
  * EMS fonts (Evil Mad Scientist Laboratories) - SVG font nét đơn, dựa trên các font script của Google Fonts.
    https://gitlab.com/oskay/svg-fonts  (bản sao: github.com/TobiasGrothmann/plottery/fonts/fonts)
  * Mistral SingleLine (isdaT-type) - OTF-SVG, đường tâm của chữ Mistral của Roger Excoffon.
    https://github.com/isdat-type/Mistral-SingleLine

Các font này chỉ có Latin-1 (không có ơ ư, dấu hỏi, dấu nặng, dấu chồng như ấ ầ ẩ ...), nên script này:
  1. đọc nét của từng ký tự (ASCII + vài ký tự Latin cần dùng),
  2. tách HÌNH DẤU (sắc, huyền, ngã, mũ, trema...) ngay từ các ký tự có sẵn của chính font đó (é, è, ã, â, ä ...),
  3. xuất ra JSON gọn; phần ghép dấu tiếng Việt thực hiện trong src/stroke.js.

Cách dùng:
  python3 tools/make_natural.py <thư_mục_chứa_các_file_.svg> [<MistralSingleLine.otf>]
"""
import html
import json
import math
import re
import sys
import unicodedata
from pathlib import Path

# khóa -> (file nguồn, tên hiển thị, mô tả ngắn)
FONTS = {
    "allure": ("EMSAllure.svg", "Allure", "Thư pháp mảnh, sang trọng"),
    "invite": ("EMSInvite.svg", "Invite", "Kiểu thiệp mời, nét bay bổng"),
    "decorous": ("EMSDecorousScript.svg", "Decorous", "Chữ nghiêng cổ điển, trang trọng"),
    "brush": ("EMSBrush.svg", "Brush", "Nét bút lông, nhiều hoa mỹ"),
    "society": ("EMSSociety.svg", "Society", "Chữ nghiêng, đuôi dài"),
    "bird": ("EMSBird.svg", "Bird", "Viết tay nhẹ, dễ đọc"),
    "casual": ("EMSCasualHand.svg", "Casual Hand", "Chữ viết tay đời thường"),
    "delight": ("EMSDelight.svg", "Delight", "Chữ nối học trò, gọn gàng"),
    "mistral": ("Mistral SingleLine OTF-SVG-Regular.otf", "Mistral SingleLine", "Chữ nối nghiêng, nét rất liền"),
}

KEEP = ([chr(c) for c in range(32, 127)]
        + list("ıİÆæÇçØøßÐ“”–—‘’€°")
        + list("ĂăÂâÊêÔôĐđ"))
# ký tự có dấu dùng làm nguồn lấy hình dấu: (dấu, ký tự có dấu, ký tự gốc)
LOWER_SRC = {"acute": ("é", "e"), "grave": ("è", "e"), "tilde": ("õ", "o"), "circ": ("â", "a"), "breve": ("ă", "a"), "diaer": ("ö", "o")}
UPPER_SRC = {"acute": ("É", "E"), "grave": ("È", "E"), "tilde": ("Õ", "O"), "circ": ("Â", "A"), "breve": ("Ă", "A"), "diaer": ("Ö", "O")}
CAP_REF = "AEHNMT"  # đo chiều cao chữ hoa
NUM = re.compile(r"[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?")


def flatten_path(d, tol=0.6):
    """SVG path -> danh sách nét (list các điểm), Bezier được rải thành đoạn thẳng."""
    strokes, cur = [], None
    x = y = sx = sy = 0.0
    for cmd, args in re.findall(r"([MmLlHhVvCcSsQqZz])([^MmLlHhVvCcSsQqZz]*)", d):
        n = [float(v) for v in NUM.findall(args)]
        rel = cmd.islower()
        c = cmd.upper()
        if c == "Z":
            if cur and len(cur) > 1:
                cur.append((sx, sy))
            x, y = sx, sy
            continue
        step = {"M": 2, "L": 2, "H": 1, "V": 1, "C": 6, "S": 4, "Q": 4}[c]
        for i in range(0, len(n) - step + 1, step):
            a = n[i:i + step]
            if c == "M" and i == 0:
                if cur and len(cur) > 1:
                    strokes.append(cur)
                x, y = (x + a[0], y + a[1]) if rel else (a[0], a[1])
                sx, sy = x, y
                cur = [(x, y)]
            elif c in "ML":
                x, y = (x + a[0], y + a[1]) if rel else (a[0], a[1])
                cur.append((x, y))
            elif c == "H":
                x = x + a[0] if rel else a[0]
                cur.append((x, y))
            elif c == "V":
                y = y + a[0] if rel else a[0]
                cur.append((x, y))
            elif c == "C":
                p = [(x, y)] + [((x + a[j], y + a[j + 1]) if rel else (a[j], a[j + 1])) for j in (0, 2, 4)]
                cur.extend(bez(p, tol)[1:])
                x, y = p[3]
            elif c == "S":  # đủ dùng: coi điểm điều khiển 1 trùng điểm đầu
                p0 = (x, y)
                p2 = (x + a[0], y + a[1]) if rel else (a[0], a[1])
                p3 = (x + a[2], y + a[3]) if rel else (a[2], a[3])
                cur.extend(bez([p0, p0, p2, p3], tol)[1:])
                x, y = p3
            elif c == "Q":
                q1 = (x + a[0], y + a[1]) if rel else (a[0], a[1])
                q2 = (x + a[2], y + a[3]) if rel else (a[2], a[3])
                p0 = (x, y)
                c1 = (p0[0] + 2 / 3 * (q1[0] - p0[0]), p0[1] + 2 / 3 * (q1[1] - p0[1]))
                c2 = (q2[0] + 2 / 3 * (q1[0] - q2[0]), q2[1] + 2 / 3 * (q1[1] - q2[1]))
                cur.extend(bez([p0, c1, c2, q2], tol)[1:])
                x, y = q2
    if cur and len(cur) > 1:
        strokes.append(cur)
    return strokes


def bez(p, tol):
    chord = sum(math.dist(p[i], p[i + 1]) for i in range(3))
    n = max(4, min(40, int(chord / (tol * 14)) + 1))
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((u ** 3 * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t ** 3 * p[3][0],
                    u ** 3 * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t ** 3 * p[3][1]))
    return out


def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy)
    best, idx = -1, 0
    for i in range(1, len(pts) - 1):
        d = (math.hypot(pts[i][0] - x1, pts[i][1] - y1) if L == 0
             else abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / L)
        if d > best:
            best, idx = d, i
    if best <= eps:
        return [pts[0], pts[-1]]
    return rdp(pts[:idx + 1], eps)[:-1] + rdp(pts[idx:], eps)


def load_svg_font(path):
    t = Path(path).read_text(encoding="utf-8", errors="ignore")
    upm = float((re.search(r'units-per-em="([\d.]+)"', t) or [0, "1000"])[1])
    dflt = float((re.search(r"<font\b[^>]*horiz-adv-x=\"([\d.]+)\"", t) or [0, upm])[1])
    g = {}
    for m in re.finditer(r"<glyph\b([^>]*?)/?>", t):
        a = m.group(1)
        u = re.search(r'\bunicode="([^"]*)"', a)
        if not u:
            continue
        ch = html.unescape(u.group(1))
        if len(ch) != 1:
            continue
        d = re.search(r'\bd="([^"]*)"', a)
        adv = re.search(r'horiz-adv-x="([\d.\-]+)"', a)
        g[ch] = (float(adv.group(1)) if adv else dflt, flatten_path(d.group(1)) if d else [])
    meta = re.search(r"<metadata>(.*?)</metadata>", t, re.S)
    return upm, g, (meta.group(1).strip() if meta else "")


def load_otf_svg(path):
    from fontTools.ttLib import TTFont
    f = TTFont(path)
    cm, order = f.getBestCmap(), f.getGlyphOrder()
    docs = {}
    for d in f["SVG "].docList:
        m = re.search(r'\sd="([^"]*)"', d.data)
        docs[d.startGlyphID] = flatten_path(m.group(1)) if m else []
    g = {}
    for cp, name in cm.items():
        g[chr(cp)] = (float(f["hmtx"][name][0]), docs.get(order.index(name), []))
    # dấu rời (U+0300...) dùng làm nguồn lấy hình dấu khi font không có ký tự dựng sẵn
    return float(f["head"].unitsPerEm), g, ""


def same(a, b, tol=1.5):
    return len(a) == len(b) and all(abs(p[0] - q[0]) < tol and abs(p[1] - q[1]) < tol for p, q in zip(a, b))


def anchor(strokes):
    """(x, đỉnh) của chữ: x = tâm của nửa trên chữ, dùng để đặt dấu. Phải giống hệt hàm anchor() trong src/stroke.js."""
    pts = [p for s in strokes for p in s]
    top = min(p[1] for p in pts)
    band = top + 0.5 * (22 - top)
    xs = [p[0] for p in pts if p[1] <= band]
    return (min(xs) + max(xs)) / 2, top


def bbox(strokes):
    xs = [p[0] for s in strokes for p in s]
    ys = [p[1] for s in strokes for p in s]
    return min(xs), max(xs), min(ys), max(ys)


def build(key, src, other):
    fn, label, desc = FONTS[key]
    path = Path(src) / fn
    if fn.endswith(".otf"):
        upm, g, meta = load_otf_svg(other or path)
    else:
        upm, g, meta = load_svg_font(path)
    caps = [bbox(g[c][1])[3] for c in CAP_REF if c in g and g[c][1]]
    cap = sum(caps) / len(caps)
    u = 21.0 / cap  # đơn vị font -> đơn vị lưới (chữ hoa cao 21, đường cơ sở y=22, y hướng xuống)

    def conv(strokes, dx=0.0, simplify=True):
        out = []
        for s in strokes:
            pts = [((p[0] - dx) * u, 22 - p[1] * u) for p in s]
            if simplify:
                pts = rdp(pts, 0.035)
            if len(pts) >= 2:
                out.append([[round(a, 1), round(b, 1)] for a, b in pts])
        return out

    glyphs = {}
    for ch in KEEP:
        if ch in g and (g[ch][1] or ch == " "):
            glyphs[ch] = [round(g[ch][0] * u, 1), conv(g[ch][1])]
    glyphs[" "] = [round((g.get(" ", (cap * 0.45, []))[0]) * u, 1), []]

    marks = {}
    for name, table in (("lo", LOWER_SRC), ("up", UPPER_SRC)):
        for mk, (pre, base) in table.items():
            if pre not in g or base not in g:
                continue
            S, B = g[pre][1], g[base][1]
            extra = [s for s in S if not any(same(s, b) for b in B)]
            if not extra or len(extra) == len(S):
                extra = S[len(B):]
            if not extra:
                continue
            ax, top = anchor(conv(B, 0, False))
            # x tính từ tâm trên của chữ gốc, y tính từ đỉnh chữ gốc: ghép sang chữ khác chỉ cần cộng lại
            ms = [[[x - ax, y - top] for x, y in s] for s in conv(extra, 0, False)]
            # chữ hoa kiểu thư pháp có nét bay, tâm hộp chữ không phải chỗ đặt dấu: giới hạn độ lệch ngang
            lim = 3.0 if name == "lo" else 2.0
            xs = [p[0] for s in ms for p in s]
            mid = (min(xs) + max(xs)) / 2
            sh = max(-lim, min(lim, mid)) - mid
            marks.setdefault(name, {})[mk] = [[[round(x + sh, 1), round(y, 1)] for x, y in s] for s in ms]
    xh = bbox(g["x"][1])[3] * u if "x" in g else 13
    out = {"name": label, "desc": desc, "cap": 21, "xh": round(xh, 1), "g": glyphs, "m": marks}
    return out, meta


def main(src, other=None):
    data, metas = {}, {}
    for key in FONTS:
        try:
            data[key], metas[key] = build(key, src, other)
        except FileNotFoundError as e:
            print("bỏ qua", key, e)
            continue
        n = sum(len(s) for g in data[key]["g"].values() for s in g[1])
        print(f"{key:9s} ký tự={len(data[key]['g']):3d} điểm={n:5d} dấu={ {k: list(v) for k, v in data[key]['m'].items()} }")
    root = Path(__file__).resolve().parent.parent
    (root / "vendor/natural.json").write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("vendor/natural.json:", round((root / "vendor/natural.json").stat().st_size / 1024), "KB")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
