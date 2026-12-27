"""
Automated image optimizer for portfolio assets.
Converts heavy raster images to crisp, Retina-ready WebP (preserving transparency)
and optimizes favicon/icon assets in place without visible quality loss.
"""

from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent

# (source_path, target_path, max_width, quality)
WEBP_TARGETS = [
    ("src/assets/experience-hologram.png", "src/assets/experience-hologram.webp", 1200, 88),
    ("src/assets/hero-safik-cutout.png", "src/assets/hero-safik-cutout.webp", 880, 88),
    ("src/assets/hero_character.png", "src/assets/hero_character.webp", 768, 85),
    ("src/assets/projects-hero-cutout.png", "src/assets/projects-hero-cutout.webp", 861, 88),
    ("src/assets/safik_portrait.png", "src/assets/safik_portrait.webp", 640, 88),
    ("src/assets/mask.png", "src/assets/mask.webp", 512, 86),
    ("src/assets/about-studio-art.jpg", "src/assets/about-studio-art.webp", 960, 86),
    ("src/assets/logo/arogyamgridtech.png", "src/assets/logo/arogyamgridtech.webp", 160, 88),
    ("src/assets/castack.jpg", "src/assets/castack.webp", 512, 86),
]

IN_PLACE_TARGETS = [
    ("public/safik.jpg", 256, 85, "JPEG"),
]


def resize_if_needed(img: Image.Image, max_width: int) -> Image.Image:
    if img.width <= max_width:
        return img
    ratio = max_width / float(img.width)
    new_height = max(1, round(img.height * ratio))
    return img.resize((max_width, new_height), Image.Resampling.LANCZOS)


def main() -> None:
    total_before = 0
    total_after = 0

    print(f"{'Asset':45s} {'Before':>10s} {'After':>10s} {'Saved':>8s}")
    print("-" * 77)

    for src_rel, dst_rel, max_w, quality in WEBP_TARGETS:
        src = ROOT / src_rel
        dst = ROOT / dst_rel
        if not src.exists():
            continue

        before_bytes = src.stat().st_size
        with Image.open(src) as im:
            # Preserve alpha cleanly for LA / P / RGBA modes
            has_alpha = im.mode in ("RGBA", "LA") or ("transparency" in im.info)
            converted = im.convert("RGBA" if has_alpha else "RGB")
            resized = resize_if_needed(converted, max_w)
            resized.save(dst, format="WEBP", quality=quality, method=6)

        after_bytes = dst.stat().st_size
        total_before += before_bytes
        total_after += after_bytes
        saved_pct = (1 - after_bytes / before_bytes) * 100
        print(
            f"{dst_rel:45s} {before_bytes/1024:7.1f} KB {after_bytes/1024:7.1f} KB {saved_pct:6.1f}%"
        )

    for rel_path, max_w, quality, fmt in IN_PLACE_TARGETS:
        target = ROOT / rel_path
        if not target.exists():
            continue
        before_bytes = target.stat().st_size
        with Image.open(target) as im:
            if fmt == "JPEG":
                converted = im.convert("RGB")
                resized = resize_if_needed(converted, max_w)
                resized.save(target, format="JPEG", quality=quality, optimize=True, progressive=True)
            else:
                converted = im.convert("RGBA") if im.mode in ("RGBA", "LA", "P") else im.convert("RGB")
                resized = resize_if_needed(converted, max_w)
                resized.save(target, format="PNG", optimize=True)

        after_bytes = target.stat().st_size
        total_before += before_bytes
        total_after += after_bytes
        saved_pct = (1 - after_bytes / before_bytes) * 100
        print(
            f"{rel_path:45s} {before_bytes/1024:7.1f} KB {after_bytes/1024:7.1f} KB {saved_pct:6.1f}%"
        )

    print("-" * 77)
    total_saved = (1 - total_after / total_before) * 100 if total_before else 0.0
    print(
        f"{'TOTAL':45s} {total_before/1024:7.1f} KB {total_after/1024:7.1f} KB {total_saved:6.1f}%"
    )


if __name__ == "__main__":
    main()
