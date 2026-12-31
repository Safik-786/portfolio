"""Turn output from render-metro-guideway-source-projection.mjs into a PNG."""
import argparse
import json
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser()
parser.add_argument("projection_json")
parser.add_argument("output_png")
args = parser.parse_args()
with open(args.projection_json, encoding="utf-8") as f:
    data = json.load(f)
w, h = data["width"], data["height"]
im = Image.new("RGB", (2 * w + 48, h + 160), "#edf1f2")
draw = ImageDraw.Draw(im)
def font(size, bold=False):
    try:
        name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
        return ImageFont.truetype(name, size)
    except OSError:
        return ImageFont.load_default()

draw.text((24, 18), "Puri metro · Jagannath Heritage approach",
          font=font(28, True), fill="#263743")
for x, side, title in [(16, "before", "BEFORE · deployed source"),
                       (w + 32, "after", "AFTER · corrected source")]:
    panel = Image.new("RGB", (w, h), "#c4d9e5")
    painter = ImageDraw.Draw(panel)
    painter.rectangle((0, int(h * .62), w, h), fill="#a5b5ad")
    for t in data[side]:
        painter.polygon(list(zip(t["xy"][::2], t["xy"][1::2])), fill=t["color"])
    im.paste(panel, (x, 80))
    draw.text((x, 54), title, font=font(20, True), fill="#263743")
draw.text((20, 80+h+12),
          "Source-mesh projection from the same camera; not a live WebGL screenshot. Actual deck and rail geometry only.",
          font=font(17), fill="#475461")
im.save(args.output_png)
