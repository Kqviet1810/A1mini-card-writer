#!/usr/bin/env python3
"""Tạo vendor/centerline.json: biến font viền có sẵn (Great Vibes, Dancing Script...) thành chữ NÉT ĐƠN
bằng cách lấy đường tâm (xương) của từng ký tự, giống kỹ thuật "centerline trace" của Inkscape / PlotMyDoc.

Các font này đã có đủ chữ tiếng Việt dựng sẵn nên không cần ghép dấu: mỗi ký tự được vẽ ra ảnh lớn,
làm mỏng thành xương 1 điểm ảnh, nối thành nét, bỏ gai nhỏ, nối thẳng qua chỗ nét giao nhau, kéo dài đầu nét
bù phần xương bị co lại, rồi làm trơn. Kết quả cùng định dạng với natural.json (đơn vị lưới: chữ hoa cao 21,
đường cơ sở y=22, y hướng xuống).

Cần: pip install numpy scipy scikit-image pillow fonttools   (chỉ dùng khi tạo dữ liệu, không cần để chạy app)
  python3 tools/make_centerline.py
"""
import json
import math
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
from skimage.morphology import skeletonize

ROOT = Path(__file__).resolve().parent.parent
S = 900  # số điểm ảnh cho 1 em
# khóa -> (file font, độ đậm nếu là font biến thiên, tên hiển thị, mô tả)
FONTS = {
    "greatvibes": ("GreatVibes.ttf", None, "Great Vibes", "Thư pháp bay bổng, hợp thiệp cưới"),
    "dancing": ("DancingScript.ttf", 500, "Dancing Script", "Viết tay vui, nét tròn đều"),
    "charm": ("Charm.ttf", None, "Charm", "Chữ nghiêng mềm, dễ đọc"),
    "alexbrush": ("AlexBrush.ttf", None, "Alex Brush", "Nét bút lông đậm chất thư pháp"),
}
CHARS = ([chr(c) for c in range(0x20, 0x7F)] + [chr(c) for c in range(0xC0, 0x100) if chr(c).isalpha()]
         + list("ĂăĐđĨĩŨũıƠơƯư–—‘’“”")
         + [chr(c) for c in range(0x1EA0, 0x1EFA)])
CAP = "HEMN"


def font_file(name, weight):
    path = ROOT / "fonts" / name
    if weight is None:
        return str(path)
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont
    f = instantiateVariableFont(TTFont(path), {"wght": weight})
    tmp = Path(tempfile.mkdtemp()) / name
    f.save(tmp)
    return str(tmp)


def render(font, ch):
    adv = font.getlength(ch)
    w, h = int(adv + 1.6 * S), int(2.4 * S)
    m, base = int(0.5 * S), int(1.5 * S)
    img = Image.new("L", (w, h), 0)
    ImageDraw.Draw(img).text((m, base), ch, font=font, fill=255, anchor="ls")
    return np.asarray(img) > 127, m, base, adv


NB = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def trace(sk, dist):
    """Từ ảnh xương -> danh sách (cạnh = dãy điểm, nút đầu, nút cuối), cùng toạ độ nút."""
    ys, xs = np.nonzero(sk)
    pix = set(zip(ys.tolist(), xs.tolist()))
    nbrs = {p: [(p[0] + dy, p[1] + dx) for dy, dx in NB if (p[0] + dy, p[1] + dx) in pix] for p in pix}
    # gộp cụm điểm giao (các điểm có >=3 láng giềng nằm sát nhau) thành 1 nút
    junc = {p for p, n in nbrs.items() if len(n) >= 3}
    node_of, nodes = {}, []
    for p in junc:
        if p in node_of:
            continue
        stack, comp = [p], []
        node_of[p] = len(nodes)
        while stack:
            q = stack.pop()
            comp.append(q)
            for r in nbrs[q]:
                if r in junc and r not in node_of:
                    node_of[r] = len(nodes)
                    stack.append(r)
        nodes.append(comp)
    for p, n in nbrs.items():
        if len(n) == 1 and p not in node_of:
            node_of[p] = len(nodes)
            nodes.append([p])
    centers = [(sum(q[0] for q in c) / len(c), sum(q[1] for q in c) / len(c)) for c in nodes]
    seen, edges = set(), []
    for ni, comp in enumerate(nodes):
        for p in comp:
            for q in nbrs[p]:
                if q in node_of and node_of[q] == ni:
                    continue
                path, prev, cur = [p, q], p, q
                if (p, q) in seen:
                    continue
                while cur not in node_of:
                    nxt = [r for r in nbrs[cur] if r != prev and r not in path[-3:]]
                    if not nxt:
                        break
                    prev, cur = cur, nxt[0]
                    path.append(cur)
                end = node_of.get(cur, -1)
                seen.add((path[-1], path[-2]))
                seen.add((p, q))
                edges.append([path, ni, end])
    # vòng khép kín không có nút (ví dụ chữ o): lấy 1 điểm bất kỳ làm đầu
    used = {q for e in edges for q in e[0]} | set(node_of)
    rest = pix - used
    loops = []
    while rest:
        p = next(iter(rest))
        path, prev, cur = [p], None, p
        while True:
            nxt = [r for r in nbrs[cur] if r != prev and r in rest and r not in path]
            if not nxt:
                break
            prev, cur = cur, nxt[0]
            path.append(cur)
        rest -= set(path)
        if len(path) > 3:
            path.append(path[0])
            loops.append(path)
    return edges, centers, loops


def tangent(path, k, from_start=True):
    pts = path[: k + 1] if from_start else path[::-1][: k + 1]
    a, b = np.array(pts[0], float), np.array(pts[-1], float)
    v = b - a
    n = np.linalg.norm(v)
    return v / n if n else v


def stitch(edges, centers, dist):
    """Bỏ gai, rồi ở mỗi nút giao nối các cạnh đi thẳng qua nhau; trả về danh sách nét (dãy điểm y,x)."""
    def radius(p):
        return float(dist[int(round(p[0])), int(round(p[1]))])

    for _ in range(3):  # bỏ gai: cạnh ngắn có một đầu cụt
        deg = {}
        for e in edges:
            for n in (e[1], e[2]):
                if n >= 0:
                    deg[n] = deg.get(n, 0) + 1
        keep = []
        for e in edges:
            path, a, b = e
            ends_free = deg.get(a, 0) <= 1 or b < 0 or deg.get(b, 0) <= 1
            junction = max(deg.get(a, 0), deg.get(b, 0) if b >= 0 else 0) >= 3
            r = radius(path[0] if deg.get(a, 0) >= 3 else path[-1])
            if ends_free and junction and len(path) < 2.0 * r + 8:
                continue
            keep.append(e)
        edges = keep
    # ghép đầu-cuối thành chuỗi
    inc = {}
    for i, (path, a, b) in enumerate(edges):
        inc.setdefault(a, []).append((i, 0))
        if b >= 0:
            inc.setdefault(b, []).append((i, 1))
    link = {}  # (i, end) -> (j, end) nối thẳng
    for n, lst in inc.items():
        if len(lst) < 2:
            continue
        k = 10
        vs = []
        for i, end in lst:
            p = edges[i][0]
            vs.append(tangent(p, min(k, len(p) - 1), end == 0))
        cand = sorted(((float(vs[x] @ vs[y]), x, y) for x in range(len(lst)) for y in range(x + 1, len(lst))))
        used = set()
        for c, x, y in cand:
            if c > -0.45 or x in used or y in used:
                continue
            link[lst[x]] = lst[y]
            link[lst[y]] = lst[x]
            used.update((x, y))
    done, strokes = set(), []

    def walk(i, end):
        """đi từ cạnh i, bắt đầu ở đầu `end`, theo các liên kết"""
        pts = []
        while i not in done:
            done.add(i)
            p = edges[i][0]
            p = p if end == 0 else p[::-1]
            pts.extend(p if not pts else p[1:])
            nxt = link.get((i, 1 - end))
            if not nxt:
                break
            i, end = nxt
        return pts

    # bắt đầu từ cạnh có đầu không liên kết
    for i in range(len(edges)):
        if i in done:
            continue
        for end in (0, 1):
            if (i, end) not in link:
                strokes.append(walk(i, end))
                break
    for i in range(len(edges)):
        if i not in done:
            strokes.append(walk(i, 0))
    return strokes


def smooth(pts, win=7, passes=2):
    a = np.array(pts, float)
    if len(a) < 5:
        return a
    closed = np.linalg.norm(a[0] - a[-1]) < 1.5
    for _ in range(passes):
        w = min(win, len(a) // 2 * 2 - 1)
        if w < 3:
            break
        h = w // 2
        pad = np.concatenate([a[-h - 1:-1], a, a[1:h + 1]]) if closed else np.concatenate([np.repeat(a[:1], h, 0), a, np.repeat(a[-1:], h, 0)])
        k = np.ones(w) / w
        b = np.stack([np.convolve(pad[:, 0], k, "valid"), np.convolve(pad[:, 1], k, "valid")], 1)
        if not closed:
            b[0], b[-1] = a[0], a[-1]
        a = b
    return a


def rdp(pts, eps):
    pts = [tuple(p) for p in pts]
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


def skeleton_strokes(mask):
    """mask -> các nét (list các (y, x) theo điểm ảnh)."""
    dist = ndimage.distance_transform_edt(mask)
    sk = skeletonize(mask)
    lab, n = ndimage.label(sk, structure=np.ones((3, 3)))
    strokes = []
    for comp in range(1, n + 1):
        part = lab == comp
        count = int(part.sum())
        ys, xs = np.nonzero(part)
        r = float(dist[part].max())
        if count < max(6, 0.7 * r):  # chấm tròn (chấm chữ i, dấu nặng): vẽ thành một nét rất ngắn
            cy, cx = ys.mean(), xs.mean()
            strokes.append([(cy + .12 * r, cx - .3 * r), (cy - .12 * r, cx + .3 * r)])
            continue
        edges, centers, loops = trace(part, dist)
        for p in stitch(edges, centers, dist):
            strokes.append(p)
        strokes.extend(loops)
    out = []
    for st in strokes:
        if len(st) < 2:
            continue
        a = smooth(st)
        # kéo dài hai đầu bù phần xương bị co lại (tối đa bằng bán kính nét tại đầu)
        if len(a) > 4 and np.linalg.norm(a[0] - a[-1]) > 2:
            for end in (0, -1):
                p = a[end]
                q = a[min(8, len(a) - 1)] if end == 0 else a[-1 - min(8, len(a) - 1)]
                v = p - q
                nv = np.linalg.norm(v)
                rr = float(dist[int(round(p[0])), int(round(p[1]))])
                if nv:
                    ext = p + v / nv * rr * 0.6
                    a = np.vstack([ext, a]) if end == 0 else np.vstack([a, ext])
        out.append(a)
    return out


def build(key):
    fn, weight, label, desc = FONTS[key]
    font = ImageFont.truetype(font_file(fn, weight), S)
    # chiều cao chữ hoa -> đơn vị lưới
    caps = []
    for c in CAP:
        l, t, r, b = font.getbbox(c, anchor="ls")
        caps.append(-t)
    u = 21.0 / (sum(caps) / len(caps))
    g = {}
    for ch in CHARS:
        if ch == " ":
            g[" "] = [round(font.getlength(" ") * u, 1), []]
            continue
        if font.getmask(ch).getbbox() is None:
            continue
        mask, m, base, adv = render(font, ch)
        if not mask.any():
            continue
        strokes = []
        for a in skeleton_strokes(mask):
            pts = [((x - m) * u, 22 + (y - base) * u) for y, x in a]
            pts = rdp(pts, 0.06)
            if len(pts) >= 2:
                strokes.append([[round(x, 1), round(y, 1)] for x, y in pts])
        g[ch] = [round(adv * u, 1), strokes]
    xl, xt, xr, xb = font.getbbox("x", anchor="ls")
    return {"name": label, "desc": desc, "cap": 21, "xh": round(-xt * u, 1), "g": g, "m": {}}


def main(keys):
    from concurrent.futures import ProcessPoolExecutor
    path = ROOT / "vendor/centerline.json"
    data = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    with ProcessPoolExecutor(max_workers=min(len(keys), 4)) as ex:
        for k, res in zip(keys, ex.map(build, keys)):
            data[k] = res
            n = sum(len(s) for g in res["g"].values() for s in g[1])
            print(f"{k:11s} ký tự={len(res['g'])} điểm={n}", flush=True)
    data = {k: data[k] for k in FONTS if k in data}
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("vendor/centerline.json:", round(path.stat().st_size / 1024), "KB")


if __name__ == "__main__":
    main(sys.argv[1:] or list(FONTS))
