#!/usr/bin/env python3
"""Square cover photos for the boat cards on the home page (AR + EN).

For each card's first photo: find the square window with the most detail (the boat, not open
sea or sky), crop it, resize to 800x800 with Lanczos, sharpen lightly, save as WebP in
Orca/images/cards/<slug>.webp. A manual focus can be set in FOCUS (0 = left/top, 1 = right/bottom).

    python3 boats-src/cards.py            # all covers listed in Orca/index.html
"""
import json, re, sys
from pathlib import Path
from PIL import Image, ImageFilter, ImageOps

SITE = Path(__file__).resolve().parent.parent / 'Orca'
OUT = SITE / 'images' / 'cards'
SIZE = 800
FOCUS = json.loads((Path(__file__).parent / 'card-focus.json').read_text()) if (Path(__file__).parent / 'card-focus.json').exists() else {}


def best_offset(img, side, horizontal):
    """Offset of the square window with the most edge energy, with a mild pull to the centre."""
    small_scale = 200 / max(img.size)
    sm = img.resize((max(1, round(img.width * small_scale)), max(1, round(img.height * small_scale))))
    edges = sm.convert('L').filter(ImageFilter.FIND_EDGES)
    w, h = edges.size
    px = edges.load()
    cols = [sum(px[x, y] for y in range(h)) for x in range(w)] if horizontal else [sum(px[x, y] for x in range(w)) for y in range(h)]
    win = round(side * small_scale)
    span = len(cols) - win
    if span <= 0:
        return 0
    best, best_s = 0, -1
    for o in range(span + 1):
        s = sum(cols[o:o + win])
        centre = 1 - 0.15 * abs((o / span) - 0.5) * 2  # up to -15% at the edges
        if s * centre > best_s:
            best, best_s = o, s * centre
    return round(best / small_scale)


def trim(img):
    """Cut plain white/black frames off the photo's edges."""
    g = img.convert('L')
    w, h = g.size
    px = g.load()
    def plain(vals):
        return max(vals) - min(vals) < 18 and (min(vals) > 235 or max(vals) < 20)
    top = 0
    while top < h // 4 and plain([px[x, top] for x in range(0, w, 4)]): top += 1
    bottom = h
    while bottom > h * 3 // 4 and plain([px[x, bottom - 1] for x in range(0, w, 4)]): bottom -= 1
    left = 0
    while left < w // 4 and plain([px[left, y] for y in range(0, h, 4)]): left += 1
    right = w
    while right > w * 3 // 4 and plain([px[right - 1, y] for y in range(0, h, 4)]): right -= 1
    return img.crop((left, top, right, bottom)) if (left, top, right, bottom) != (0, 0, w, h) else img


def best_source(src):
    """The larger of the .webp and its .jpg original, when both exist."""
    jpg = src.with_suffix('.jpg')
    if jpg.exists():
        a, b = Image.open(jpg).size, Image.open(src).size
        if a[0] * a[1] > b[0] * b[1]:
            return jpg
    return src


def square(src, slug):
    cfg = FOCUS.get(slug, {})
    if cfg.get('src'):
        src = SITE / cfg['src']
    img = trim(ImageOps.exif_transpose(Image.open(best_source(src))).convert('RGB'))
    w, h = img.size
    side = min(w, h)
    horizontal = w > h
    if 'focus' in cfg:
        off = round((max(w, h) - side) * cfg['focus'])
    else:
        off = best_offset(img, side, horizontal)
    box = (off, 0, off + side, side) if horizontal else (0, off, side, off + side)
    sq = img.crop(box).resize((SIZE, SIZE), Image.LANCZOS)
    # more sharpening when the source had to be enlarged
    amount = 90 if side < SIZE else 60
    sq = sq.filter(ImageFilter.UnsharpMask(radius=1.2, percent=amount, threshold=2))
    sq = ImageOps.autocontrast(sq, cutoff=0.3, preserve_tone=True)
    OUT.mkdir(parents=True, exist_ok=True)
    dest = OUT / f'{slug}.webp'
    sq.save(dest, 'WEBP', quality=84, method=6)
    return dest, (w, h), box


def covers():
    html = (SITE / 'index.html').read_text()
    out = {}
    for m in re.finditer(r'<div class="package-card [^"]*" id="[^"]*"', html):
        seg = html[m.end():m.end() + 8000]
        slug = re.search(r'href="boats/([^"#?]+)"', seg).group(1)
        src = re.search(r'<img class="slide active" src="([^"]+)"', seg).group(1).split('?')[0]
        if src.startswith('images/cards/'):
            src = re.search(r'data-orig="([^"]+)"', seg).group(1)
        out.setdefault(slug, src)
    return out


if __name__ == '__main__':
    only = sys.argv[1:]
    for slug, src in covers().items():
        if only and slug not in only:
            continue
        dest, size, box = square(SITE / src, slug)
        print(f'{slug:18} {size} crop {box} -> {dest.relative_to(SITE)}')
