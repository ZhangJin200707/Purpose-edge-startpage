"""Generate the local Edge extension icons (no third-party downloads)."""
from pathlib import Path
from PIL import Image, ImageDraw


def make_icon(size: int) -> Image.Image:
    scale = 4
    n = size * scale
    img = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    px = img.load()
    for y in range(n):
        for x in range(n):
            t = (x + y) / (2 * n)
            px[x, y] = (
                round(18 + 24 * t),
                round(49 + 48 * t),
                round(88 + 56 * t),
                255,
            )
    mask = Image.new("L", (n, n), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, n - 1, n - 1), radius=round(n * 0.27), fill=255)
    img.putalpha(mask)

    # A luminous four-point Purpose star, drawn as a polygon for crisp small sizes.
    cx, cy = n * 0.5, n * 0.5
    outer = n * 0.37
    waist = n * 0.105
    points = [
        (cx, cy - outer), (cx + waist, cy - waist), (cx + outer, cy),
        (cx + waist, cy + waist), (cx, cy + outer), (cx - waist, cy + waist),
        (cx - outer, cy), (cx - waist, cy - waist),
    ]
    star = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    spx = star.load()
    for y in range(n):
        for x in range(n):
            t = min(1.0, max(0.0, (x + y) / (2 * n)))
            spx[x, y] = (
                round(116 + 25 * (1 - t)),
                round(226 - 44 * t),
                round(247 - 15 * t),
                255,
            )
    star_mask = Image.new("L", (n, n), 0)
    ImageDraw.Draw(star_mask).polygon(points, fill=255)
    star.putalpha(star_mask)
    img.alpha_composite(star)
    return img.resize((size, size), Image.Resampling.LANCZOS)


if __name__ == "__main__":
    out_dir = Path(__file__).resolve().parent.parent / "extension" / "icons"
    out_dir.mkdir(parents=True, exist_ok=True)
    for px in (16, 32, 48, 128):
        make_icon(px).save(out_dir / f"icon{px}.png")
    print("icons written to", out_dir)
