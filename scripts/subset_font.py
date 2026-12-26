#!/usr/bin/env python3
"""Create the small WOFF2 web-font subset embedded in Purpose.

The subset covers the full GB2312 repertoire, ASCII, Latin-1, common
punctuation/symbol ranges, plus every character used by the UI sources.

Usage:
    pip install -r scripts/requirements.txt
    python scripts/subset_font.py path/to/LXGWWenKaiGB-Light.ttf
    python scripts/build.py

The original font is not vendored in this repository because of its size.
It can be downloaded from https://github.com/lxgw/LxgwWenKaiGB (v1.520 is
the version used for the bundled subset, licensed under SIL OFL 1.1).
"""

from __future__ import annotations

import argparse
from pathlib import Path
import time

from fontTools import subset
from fontTools.ttLib import TTFont


ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
DEFAULT_OUT = SRC / "purpose-font.woff2"


def ui_charset() -> set[str]:
    chars: set[str] = set()

    # GB2312: symbols, Greek/Cyrillic, Japanese kana, and all 6763 hanzi.
    for hi in range(0xA1, 0xF8):
        for lo in range(0xA1, 0xFF):
            try:
                chars.update(bytes((hi, lo)).decode("gb2312"))
            except UnicodeDecodeError:
                pass

    # ASCII, Latin-1, and general punctuation / symbols.
    for start, end in (
        (0x20, 0x7E),
        (0xA0, 0xFF),
        (0x2000, 0x206F),
        (0x2190, 0x21FF),
        (0x2200, 0x22FF),
        (0x25A0, 0x25FF),
        (0x2600, 0x26FF),
        (0x3000, 0x303F),
        (0xFF00, 0xFFEF),
    ):
        chars.update(chr(cp) for cp in range(start, end + 1))

    # Everything the interface itself can print from its source text.
    for name in ("index.template.html", "styles.css", "app.js"):
        chars.update((SRC / name).read_text(encoding="utf-8"))

    return {c for c in chars if ord(c) >= 0x20 and not (0xD800 <= ord(c) <= 0xDFFF)}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("font", type=Path, help="path to LXGWWenKaiGB-Light.ttf")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="output WOFF2 path")
    args = parser.parse_args()

    if not args.font.is_file():
        parser.error(f"font file not found: {args.font}")

    chars = ui_charset()
    text = "".join(sorted(chars))

    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["*"]
    options.name_ids = ["*"]
    options.name_languages = ["*"]
    options.notdef_outline = True
    options.recommended_glyphs = True
    options.drop_tables = list(options.drop_tables) + ["FFTM"]

    font = subset.load_font(str(args.font), options)
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(text=text)
    started = time.time()
    subsetter.subset(font)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    subset.save_font(font, str(args.out), options)
    font.close()

    size = args.out.stat().st_size
    check = TTFont(str(args.out))
    print(f"requested chars: {len(chars)}")
    print(
        f"subset glyphs: {check['maxp'].numGlyphs}; "
        f"cmap: {len(check.getBestCmap())}"
    )
    print(
        f"woff2 size: {size:,} bytes ({size / 1024 / 1024:.2f} MiB); "
        f"took {time.time() - started:.1f}s"
    )
    for sample in ("目", "的", "栅", "龘", "A", "9", "：", "—", "é"):
        print(repr(sample), ord(sample) in check.getBestCmap())
    check.close()


if __name__ == "__main__":
    main()
