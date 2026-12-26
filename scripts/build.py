#!/usr/bin/env python3
"""Build Purpose as one self-contained, offline HTML file.

Reads the editable sources from ``src/`` and writes ``index.html`` at the
repository root. Only the Python standard library is required.
"""

from __future__ import annotations

import base64
from pathlib import Path
import sys


ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
OUT = ROOT / "index.html"


def data_uri(mime: str, path: Path) -> str:
    payload = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{payload}"


def main() -> None:
    template = (SRC / "index.template.html").read_text(encoding="utf-8")
    css = (SRC / "styles.css").read_text(encoding="utf-8")
    js = (SRC / "app.js").read_text(encoding="utf-8")

    font_data = data_uri("font/woff2", SRC / "purpose-font.woff2")
    font_face = (
        "@font-face {\n"
        '  font-family: "LXGW WenKai GB Light";\n'
        f'  src: url("{font_data}") format("woff2");\n'
        "  font-weight: 300;\n"
        "  font-style: normal;\n"
        "  font-display: block;\n"
        "}\n"
    )
    background_data = data_uri("image/webp", SRC / "default-bg.webp")

    assert css.count("/*__FONT_FACE__*/") == 1, "font-face placeholder must occur once"
    assert template.count("/*__CSS__*/") == 1
    assert template.count("/*__JS__*/") == 1
    assert template.count("__DEFAULT_BG__") == 1

    css = css.replace("/*__FONT_FACE__*/", font_face)
    html = (
        template.replace("/*__CSS__*/", css)
        .replace("/*__JS__*/", js)
        .replace("__DEFAULT_BG__", background_data)
    )
    assert "</script>" not in js
    assert not any(
        token in html
        for token in ("__DEFAULT_BG__", "/*__CSS__*/", "/*__JS__*/", "/*__FONT_FACE__*/")
    )

    OUT.write_text(html, encoding="utf-8", newline="\n")
    size = OUT.stat().st_size
    print(f"built: {OUT}")
    print(f"size: {size:,} bytes ({size / 1024 / 1024:.2f} MiB)")


if __name__ == "__main__":
    try:
        main()
    except (AssertionError, OSError) as exc:
        print(f"build failed: {exc}", file=sys.stderr)
        raise
