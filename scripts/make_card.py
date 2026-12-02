#!/usr/bin/env python3
"""Draw the social preview card and the icon into .github/assets/.

The picture is the plugin's argument: an open brand book whose pages are a
color swatch row, a type specimen, and three evidence marks (stated, observed,
inferred). Writes social-preview.svg (1280x640) and icon.svg (512x512), then
renders each to PNG with rsvg-convert (the icon at 1024x1024).

    python3 scripts/make_card.py

Needs rsvg-convert (librsvg) on PATH. CI does not run this. GitHub reads the
social preview only from Settings > General > Social preview, so upload the
PNG there by hand after regenerating it.
"""

import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / ".github" / "assets"

INK = "#17181b"
PAPER = "#f4efe6"
PAPER2 = "#ebe4d7"
RULE = "#c9bfae"
STATED = "#2f6f4f"
OBSERVED = "#2b5d8c"
INFERRED = "#b4762a"
SWATCHES = ["#17181b", "#c8452f", "#e7b33c", "#2b5d8c", "#7aa58b"]
SANS = "Helvetica Neue, Helvetica, Arial, sans-serif"
SERIF = "Georgia, Times New Roman, serif"
MONO = "Menlo, Courier New, monospace"


def book(x: float, y: float, s: float) -> str:
    """An open book, 600x400 at scale 1, top-left at (x, y)."""
    sw = "".join(
        f'<rect x="{40 + i * 46}" y="70" width="40" height="56" rx="4" fill="{c}"/>'
        for i, c in enumerate(SWATCHES)
    )
    lines = "".join(
        f'<rect x="40" y="{150 + i * 18}" width="{220 - (i % 3) * 40}" height="6" rx="3" fill="{RULE}"/>'
        for i in range(6)
    )
    marks = "".join(
        f'<g transform="translate(330 {80 + i * 70})">'
        f'<rect width="230" height="50" rx="8" fill="{PAPER2}"/>'
        f'<circle cx="25" cy="25" r="9" fill="{c}"/>'
        f'<text x="46" y="31" font-family="{MONO}" font-size="18" fill="{INK}">{t}</text></g>'
        for i, (t, c) in enumerate([("stated", STATED), ("observed", OBSERVED), ("inferred", INFERRED)])
    )
    return f"""<g transform="translate({x} {y}) scale({s})">
<rect x="6" y="14" width="600" height="400" rx="14" fill="#000" opacity=".35"/>
<rect width="600" height="400" rx="14" fill="{PAPER}"/>
<rect x="298" y="0" width="4" height="400" fill="{RULE}"/>
<text x="40" y="48" font-family="{MONO}" font-size="14" letter-spacing="2" fill="{INK}" opacity=".6">03 · COLOR</text>
{sw}{lines}
<text x="40" y="330" font-family="{SERIF}" font-size="64" fill="{INK}">Aa</text>
<text x="130" y="330" font-family="{SANS}" font-size="64" font-weight="700" fill="{INK}">Aa</text>
<text x="40" y="370" font-family="{MONO}" font-size="12" fill="{INK}" opacity=".55">[E-VIS-0042]</text>
<text x="330" y="48" font-family="{MONO}" font-size="14" letter-spacing="2" fill="{INK}" opacity=".6">EVIDENCE</text>
{marks}
<text x="330" y="370" font-family="{SANS}" font-size="12" fill="{INK}" opacity=".55">Unofficial. Not affiliated with the brand.</text>
</g>"""


def card() -> str:
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640" viewBox="0 0 1280 640">
<rect width="1280" height="640" fill="{INK}"/>
<text x="80" y="200" font-family="{SANS}" font-size="30" letter-spacing="6" fill="{PAPER}" opacity=".6">CLAUDE CODE PLUGIN</text>
<text x="80" y="290" font-family="{SERIF}" font-size="84" fill="{PAPER}">Unofficial</text>
<text x="80" y="380" font-family="{SERIF}" font-size="84" fill="{PAPER}">Brand Book</text>
<text x="80" y="450" font-family="{SANS}" font-size="26" fill="{PAPER}" opacity=".75">Any public site, measured and cited,</text>
<text x="80" y="488" font-family="{SANS}" font-size="26" fill="{PAPER}" opacity=".75">rendered as a PDF in its own style.</text>
{book(640, 150, 1.0)}
</svg>"""


def icon() -> str:
    marks = "".join(
        f'<circle cx="{176 + i * 80}" cy="370" r="28" fill="{c}"/>'
        for i, c in enumerate([STATED, OBSERVED, INFERRED])
    )
    sw = "".join(
        f'<rect x="{126 + i * 54}" y="150" width="44" height="120" rx="8" fill="{c}"/>'
        for i, c in enumerate(SWATCHES)
    )
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<rect width="512" height="512" rx="96" fill="{INK}"/>
<rect x="86" y="96" width="340" height="330" rx="22" fill="{PAPER}"/>
{sw}{marks}
</svg>"""


def main() -> None:
    ASSETS.mkdir(parents=True, exist_ok=True)
    for name, svg, size in [("social-preview", card(), (1280, 640)), ("icon", icon(), (1024, 1024))]:
        src = ASSETS / f"{name}.svg"
        src.write_text(svg)
        subprocess.run(
            ["rsvg-convert", "-w", str(size[0]), "-h", str(size[1]), "-o", str(ASSETS / f"{name}.png"), str(src)],
            check=True,
        )
        print(f"wrote {src.relative_to(ROOT)} and {name}.png")


if __name__ == "__main__":
    main()
