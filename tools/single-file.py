#!/usr/bin/env python3
"""Pack the app into one HTML file (styles and scripts inlined).

    python3 tools/single-file.py out.html

VexFlow is not inlined: the packed page loads it from the jsDelivr CDN instead of
vendor/dojo-shared/engrave/vendor/ (the same VexFlow 5.0.0 build).
Useful for hosts that take a single page; the files in this repository are the source.
"""
import pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
html = (root / "index.html").read_text(encoding="utf-8")
CDN = "https://cdn.jsdelivr.net/npm/vexflow@5.0.0/build/cjs/vexflow-bravura.js"

html = html.replace('<script src="vendor/dojo-shared/engrave/vendor/vexflow-bravura.js"></script>', f'<script src="{CDN}"></script>')
html = re.sub(r'<link rel="stylesheet" href="(css/[^"]+)">',
              lambda m: "<style>\n" + (root / m.group(1)).read_text(encoding="utf-8") + "</style>", html)
# Scripts in <head> (the theme, which must run before the first paint) are inlined where they are, so the
# app's scripts are not pulled up into <head> with them.
head, body = html.split("</head>", 1)
head = re.sub(r'<script src="(vendor/dojo-shared/[^"]+)"></script>',
              lambda m: "<script>\n" + (root / m.group(1)).read_text(encoding="utf-8") + "</script>", head)
html = head + "</head>" + body
# The packed page is a single file: no manifest or icon files next to it, so drop the links to them.
html = re.sub(r'<link rel="(?:manifest|icon|apple-touch-icon)" [^>]*>\n', "", html)
# the app's own scripts and the shared core copy (vendor/dojo-shared) are inlined, in the page's order
scripts = re.findall(r'<script src="((?:js|vendor/dojo-shared)/[^"]+)"></script>\n', html)
joined = "".join((root / s).read_text(encoding="utf-8") for s in scripts)
first = f'<script src="{scripts[0]}"></script>\n'
html = html.replace(first, "<script>\n" + joined + "</script>\n")
for s in scripts[1:]:
    html = html.replace(f'<script src="{s}"></script>\n', "")
outside = html.split("<script>")[0] + html.split("</script>")[-1]
assert 'src="js/' not in outside and 'src="vendor/dojo-shared/' not in outside, "a script tag was left behind"

out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "single.html")
out.write_text(html, encoding="utf-8")
print(f"wrote {out} ({len(html.encode('utf-8'))//1024} KB)")
