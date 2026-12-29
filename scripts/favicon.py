"""Draws the icon of the site's tabs, app/favicon.ico.

    python scripts/favicon.py        (needs pillow)

The calligraphy of the logo is too fine for a browser's tab, where it is 16 pixels high. The tab shows a
single letter instead: nūn, the first of Nahj, as a broad reed pen writes it, with its dot. Its left horn
is carried up and over to the tip of the flame that the logo makes, so that the letter has the logo's
outline. A phone's home screen has room for the logo itself (app/apple-icon.png).
"""
from math import cos, radians, sin
from pathlib import Path

from PIL import Image, ImageDraw

SITE = Path(__file__).resolve().parent.parent
GREEN, CREAM = (45, 90, 71), (245, 241, 235)

# At the smallest sizes the horn is stouter, and the letter and its dot are moved by parts of a pixel to where
# they fall most squarely on the pixels: size: (stouter, scale, right, down, (dot's place), dot's side)
SMALL = {
    16: (7, 0.96, 0.25, -0.5, (51.6, 63.0), 15.0),
    20: (4, 0.96, 0.0, -0.25, (52.6, 61.7), 15.0),
    24: (2, 0.96, 0.5, -0.25, (50.0, 61.9), 15.5),
}


def letter(h: float):
    """The outline of nūn on a square of 100: a start, then curves (two handles and an end) and a line."""
    return [
        (67.5 - h * 0.35, 1.5),  # the tip, and down the left side
        ((64.5 - h * 0.4, 9), (55.5, 16.5), (45.5, 24.5)),
        ((31, 36), (12.5, 45), (12.5, 63.5)),
        ((12.5, 84), (29, 98), (48.5, 98)),  # under the bowl
        ((69, 98), (87, 84.5), (87, 64)),
        ((87, 51.5), (80.5, 41.5), (72.5, 33)),  # up to its head,
        (62.5, 43.5),  # which the reed cuts on the slant
        ((69, 50), (75, 57.5), (75, 66)),  # and back inside
        ((75, 76.5), (67, 82.5), (56, 82.5)),
        ((41, 82.5), (29.5, 72.5), (29.5, 60)),
        ((29.5, 48.5), (41.5 + h * 0.3, 43), (52 + h * 0.5, 34)),
        ((63 + h * 0.8, 24.5), (72 + h, 14.5), (68.5 + h * 0.75, 1.5)),
    ]


def points(outline, steps=60):
    line = [outline[0]]
    for part in outline[1:]:
        if len(part) == 2:
            line.append(part)
            continue
        (ax, ay), (bx, by), (cx, cy), (dx, dy) = line[-1], *part
        for i in range(1, steps + 1):
            t = i / steps
            a, b, c, d = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t**2, t**3
            line.append((a * ax + b * bx + c * cx + d * dx, a * ay + b * by + c * cy + d * dy))
    return line


def rhombus(centre, side, slant):
    x, y = centre
    c, s = cos(radians(slant)) * side / 2, sin(radians(slant)) * side / 2
    return [(x + c + s, y - s + c), (x + c - s, y - s - c), (x - c - s, y + s - c), (x - c + s, y + s + c)]


def icon(size: int) -> Image.Image:
    """Drawn 32 times as large and averaged down, so each pixel has its share of the ink."""
    stouter, scale, right, down, place, side = SMALL.get(size, (0, 1, 0, 0, (52, 61.5), 16.5))
    big = Image.new('L', (size * 32, size * 32))
    for shape in (points(letter(stouter)), rhombus(place, side, 45 if size in SMALL else 48)):
        ImageDraw.Draw(big).polygon([
            ((((x - 50) * scale + 50) * size / 100 + right) * 32, (((y - 50) * scale + 50) * size / 100 + down) * 32)
            for x, y in shape
        ], fill=255)
    ink = big.resize((size, size), Image.BOX)
    return Image.composite(Image.new('RGB', ink.size, CREAM), Image.new('RGB', ink.size, GREEN), ink)


if __name__ == '__main__':
    # One for each size a tab is shown at, from 100% to 400%, and larger ones for search results and shortcuts
    # (RGBA, which Next's build asks of the pictures in an icon)
    icons = [icon(size).convert('RGBA') for size in (16, 20, 24, 32, 40, 48, 64, 96, 192)]
    icons[-1].save(SITE / 'app/favicon.ico', sizes=[one.size for one in icons], append_images=icons[:-1])
