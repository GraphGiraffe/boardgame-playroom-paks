#!/usr/bin/python3
"""Recreate the legacy raster 101 deck and cover in a separate archive directory."""
import argparse
import io
import json
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path

import cairo
import gi
from PIL import Image

gi.require_version("Rsvg", "2.0")
from gi.repository import Rsvg

ROOT = Path(__file__).resolve().parents[1]
PAPER = "#fffbf0"
# Reuse the public Elemental Brawl silhouettes. 101 owns its card composition.
ELEMENTS = {
    "red": ("fire", "#f9e1d8", "#a24533"),
    "yellow": ("earth", "#f8ebcb", "#7f5b19"),
    "green": ("air", "#e1efe3", "#2e694f"),
    "blue": ("water", "#deeff5", "#2d6680"),
}
# Balance the perceived size of wider and taller silhouettes.
OPTICAL_SCALE = {"fire": .94, "earth": 1.10, "air": 1.12, "water": .94}
HOD_COLORS = {"green": "#3e8b68", "yellow": "#e5ad37",
              "blue": "#4a9dbb", "red": "#e16b4f"}
RANKS = "2 3 4 5 6 7 8 9 10 J Q K A".split()
CENTER_SCALE = 4 / 3
CENTER_ANGLE = -9
SUIT_GRID = (("green", "yellow"), ("blue", "red"))


def label(x, y, size, value, color, outline, anchor="middle", scale=1):
    markup = (f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="DejaVu Sans" '
              f'font-weight="bold" font-size="{size}" fill="{color}" stroke="{outline}" '
              f'stroke-width="2" stroke-linejoin="round" paint-order="stroke fill">{value}</text>')
    if value in ("6", "9"):
        center = x + size * .35 if anchor == "start" else x
        half = size * .24
        width = size * .07
        # Both DejaVu Sans Bold digits extend 29 of 2048 units below the baseline.
        # Measure the gap between outlines and keep it fixed in card coordinates.
        y += size * 29 / 2048 + 2 + 3 / scale + width / 2
        path = f'<path d="M{center - half:.2f} {y:.2f}h{half * 2:.2f}" stroke-linecap="round"'
        markup += (f'{path} stroke="{outline}" stroke-width="{width + 2:.2f}"/>'
                   f'{path} stroke="{color}" stroke-width="{width:.2f}"/>')
    return markup


def emblem(art, bounds, element, ink, center_x, center_y, width, accent="#fffbed"):
    shape = bounds[element]
    # The shared artwork has different amounts of padding and different
    # proportions. Use its rendered ink width and center, including strokes.
    scale = width * OPTICAL_SCALE.get(element, 1) / shape.width
    x = center_x - (shape.x + shape.width / 2) * scale
    y = center_y - (shape.y + shape.height / 2) * scale
    return (f'<g color="{ink}" transform="translate({x:.4f} {y:.4f}) scale({scale:.6f})">'
            f'{art[element].replace("#fffbed", accent)}</g>')


def body(color, rank, variant, art, bounds):
    element, tint, dark_ink = ELEMENTS[color]
    ink = HOD_COLORS[color]
    index_x = 16
    index = label(index_x, 49, 43, rank, ink, dark_ink, "start")
    if rank == "10":
        # DejaVu's digits have equal advances. Fit two into one index slot.
        index = f'<g transform="translate({index_x} 0) scale(.5 1)">{label(0, 49, 43, rank, ink, dark_ink, "start")}</g>'
    effect = {"6": "+1" if variant == "penalty" else "↻", "7": "+2", "8": "∞",
              "10": "⇄", "K": "+5" if color == "red" else "+4", "A": "⊘"}.get(rank)
    if rank == "Q":
        # Match the suit picker's order: air and earth above water and fire.
        tiles = "".join(
            f'<rect x="{65 + column * 40}" y="{105 + row * 40}" width="30" height="30" rx="7.5" '
            f'fill="{HOD_COLORS[suit]}" stroke="{ELEMENTS[suit][2]}" stroke-width="1.5"/>'
            for row, suits in enumerate(SUIT_GRID)
            for column, suit in enumerate(suits)
        )
        center = tiles
    else:
        mark = effect or rank
        size = 88 if len(mark) == 1 else 71
        if mark == "∞":
            size *= 1.25
        center = label(100, 140 + size * .35, size, mark, ink, dark_ink, scale=CENTER_SCALE)
    # Every central mark uses the HOD logo's tilt. Corner indices stay upright.
    center = (f'<g transform="translate(100 140) rotate({CENTER_ANGLE}) '
              f'scale({CENTER_SCALE:.6f}) translate(-100 -140)">{center}</g>')
    # Larger watermarks move diagonally inward to preserve the edge clearance.
    # Rotating the second mark mirrors the same offset.
    mark = emblem(art, bounds, element, dark_ink, 136, 74, 70 * 4 / 3)
    watermark = (f'<g opacity="{.16 if rank == "Q" else .22}">{mark}'
                 f'<g transform="rotate(180 100 140)">{mark}</g></g>')
    return (f'<rect x="3" y="3" width="194" height="274" rx="18" fill="{tint}" stroke="#d8c7a7" stroke-width="5"/>'
            f'{watermark}<rect x="10" y="10" width="180" height="260" rx="14" fill="none" stroke="{PAPER}" stroke-opacity=".75" stroke-width="2"/>'
            f'{index}<g transform="rotate(180 100 140)">{index}</g>{center}')


def rasterize(svg, width, height):
    document = Rsvg.Handle.new_from_data(svg.encode())
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, width, height)
    box = Rsvg.Rectangle()
    box.width, box.height = width, height
    document.render_document(cairo.Context(surface), box)
    png = io.BytesIO()
    surface.write_to_png(png)
    png.seek(0)
    with Image.open(png) as image:
        return image.copy()


def render(svg, width, height, path):
    rasterize(svg, width, height).save(path, "WEBP", quality=92, method=4, exact=True)


def svg(viewbox, content):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{viewbox}">{content}</svg>'


def deck_back(art, bounds):
    # The HOD quadrant order also identifies the four choices on the Queen.
    rim_inset, rim_stroke = 10, 2
    content_inset = rim_inset + rim_stroke / 2
    column_offset = (100 - content_inset) / 2 * .86
    centers_x = (100 - column_offset, 100 + column_offset)
    icon_width = 60
    widths = {suit: icon_width * OPTICAL_SCALE[element]
              for suit, (element, _, _) in ELEMENTS.items()}
    heights = {suit: widths[suit] * bounds[element].height / bounds[element].width
               for suit, (element, _, _) in ELEMENTS.items()}
    # Match the visible gap between columns in the deck's rotated coordinates.
    gap = 2 * column_offset - sum(max(widths[suit] for suit in column) / 2
                                  for column in zip(*SUIT_GRID))
    top, bottom = (max(heights[suit] for suit in row) for row in SUIT_GRID)
    centers_y = (140 - (top + gap) / 2, 140 + (bottom + gap) / 2)
    # Extend the tiles beyond the card so the tilted field fills the fixed frame.
    bleed = 32
    tiles = []
    for row, suits in enumerate(SUIT_GRID):
        for column, suit in enumerate(suits):
            element, _, dark_ink = ELEMENTS[suit]
            x, y = (100 if column else -bleed), (140 if row else -bleed)
            field = HOD_COLORS[suit]
            tiles.append(f'<rect x="{x}" y="{y}" width="{100 + bleed}" height="{140 + bleed}" fill="{field}"/>')
            # The back uses the field color for the light details in the original glyphs.
            tiles.append(emblem(art, bounds, element, dark_ink, centers_x[column],
                                centers_y[row], icon_width, accent=field))
    return ('<defs><clipPath id="back-clip"><rect x="3" y="3" width="194" height="274" rx="18"/></clipPath></defs>'
            f'<g clip-path="url(#back-clip)"><g transform="rotate({CENTER_ANGLE} 100 140)">'
            + "".join(tiles) + '</g></g>'
            '<rect x="3" y="3" width="194" height="274" rx="18" fill="none" stroke="#d8c7a7" stroke-width="5"/>'
            f'<rect x="{rim_inset}" y="{rim_inset}" width="{200 - 2 * rim_inset}" height="{280 - 2 * rim_inset}" '
            f'rx="14" fill="none" stroke="{PAPER}" stroke-opacity=".75" stroke-width="{rim_stroke}"/>')


def ink_bounds(art):
    viewport = Rsvg.Rectangle()
    viewport.width = viewport.height = 100
    bounds = {}
    for element, markup in art.items():
        document = Rsvg.Handle.new_from_data(svg("0 0 100 100", f'<g id="mark">{markup}</g>').encode())
        ok, ink, _ = document.get_geometry_for_layer("#mark", viewport)
        if not ok or not ink.width or not ink.height:
            raise ValueError(f"Missing silhouette geometry for {element}")
        bounds[element] = ink
    return bounds


def visible_ink_bounds(art):
    # Curve and stroke extents from librsvg can include area with no visible ink.
    # Measure an oversampled mask for optical alignment on the card back.
    samples = 800
    units = 100 / samples
    bounds = {}
    for element, markup in art.items():
        alpha = rasterize(svg("0 0 100 100", markup), samples, samples).getchannel("A")
        left, top, right, bottom = alpha.point(lambda value: 255 if value >= 128 else 0).getbbox()
        box = Rsvg.Rectangle()
        box.x, box.y = left * units, top * units
        box.width, box.height = (right - left) * units, (bottom - top) * units
        bounds[element] = box
    return bounds


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="New directory outside the active packs")
    output = parser.parse_args().output.resolve()
    if output.is_relative_to(ROOT / "packs"):
        parser.error("The active games use shared vector assets")
    output.mkdir(parents=True)
    provider = ROOT / "packs/mage-brawl/presentation/rule-illustrations.js"
    load = """global.PlayroomViews={helpers:{playerColor:String,translator:()=>({format:o=>o.key})}};
              process.stdout.write(JSON.stringify(require(process.argv[1]).ink));"""
    art = json.loads(subprocess.check_output(["node", "-e", load, str(provider)]))
    bounds = ink_bounds(art)
    deck = output
    for color in ELEMENTS:
        for rank in RANKS:
            for variant in (("penalty", "cover") if rank == "6" else ("",)):
                path = deck / f"elements-{color}-{rank}{variant}.webp"
                render(svg("0 0 200 280", body(color, rank, variant, art, bounds)), 180, 252, path)
    render(svg("0 0 200 280", deck_back(art, visible_ink_bounds(art))),
           180, 252, deck / "elements-back.webp")
    template = (ROOT / "docs/design/catalog-covers/cover-template.svg").read_text()
    shadow = ET.fromstring(template).find("{http://www.w3.org/2000/svg}ellipse")
    cover = '<ellipse ' + ' '.join(f'{key}="{value}"' for key, value in shadow.attrib.items()) + '/>'
    # The cover uses the same cards as the table and the catalog's shared shadow.
    cover += f'<g transform="translate(64 22) rotate(-14 48 67) scale(.48)">{body("red", "9", "", art, bounds)}</g>'
    cover += f'<g transform="translate(141 22) rotate(13 48 67) scale(.48)">{body("blue", "9", "", art, bounds)}</g>'
    render(svg("0 0 300 180", cover), 600, 360, output / "cover.webp")


if __name__ == "__main__":
    main()
