"""Render icons/icon.svg to the PWA icon PNGs with headless Chromium.

Usage (from the app folder):
    uv run --with playwright python tools/make-icons.py
    (first time only: uv run --with playwright playwright install chromium)

Outputs in icons/:
    icon-192.png, icon-512.png   rounded square, transparent corners ("any")
    icon-maskable-512.png        full bleed (the OS applies its own mask)
    apple-touch-icon.png         180x180 full bleed (iOS rounds it)

The SVG is full bleed and keeps its motif inside the central 80%, so the
same artwork serves every variant; only the corner rounding differs.
"""
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SVG = (ROOT / "icons" / "icon.svg").read_text(encoding="utf-8")
OUT = ROOT / "icons"

# (file name, pixel size, rounded corners?)
TARGETS = [
    ("icon-192.png", 192, True),
    ("icon-512.png", 512, True),
    ("icon-maskable-512.png", 512, False),
    ("apple-touch-icon.png", 180, False),
]


def page_html(size, rounded):
    # Rounding is done with CSS so the corners stay truly transparent
    # (omit_background) instead of being baked into the SVG.
    radius = "22.5%" if rounded else "0"
    return f"""<!doctype html><html><body style="margin:0;background:transparent">
<div style="width:{size}px;height:{size}px;border-radius:{radius};overflow:hidden">
<div style="width:100%;height:100%">{SVG.replace('<svg ', '<svg width="100%" height="100%" ', 1)}</div>
</div></body></html>"""


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for name, size, rounded in TARGETS:
            page = browser.new_page(viewport={"width": size, "height": size},
                                    device_scale_factor=1)
            page.set_content(page_html(size, rounded))
            page.screenshot(path=str(OUT / name), omit_background=True,
                            clip={"x": 0, "y": 0, "width": size, "height": size})
            page.close()
            print("wrote", OUT / name)
        browser.close()


if __name__ == "__main__":
    main()
