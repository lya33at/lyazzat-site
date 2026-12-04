#!/usr/bin/env python3
"""
build.py — assembles the static pages in public/ from src/.

What it does (and nothing more):
  1. Inserts the shared header (src/partials/head.html) and footer (src/partials/foot.html)
     into every page in src/pages/, so navigation is written once.
  2. Replaces every {{key}} placeholder with the English text from public/assets/js/i18n.js.
     This English text is the fallback a visitor sees if JavaScript is disabled;
     with JavaScript on, main.js swaps it for Kazakh, Russian or English.
  3. Marks the current page in the menu with aria-current="page".

The output in public/ is plain HTML/CSS/JS — no server-side code, no build needed on the host.
Usage:  python3 tools/build.py
"""
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
PUBLIC = ROOT / "public"
I18N = PUBLIC / "assets" / "js" / "i18n.js"


def load_dictionary(lang: str) -> dict:
    """Read one language block from i18n.js. Each entry is on its own line: "key": "value","""
    text = I18N.read_text(encoding="utf-8")
    start = text.index("{", text.index(f"\n  {lang}: {{")) + 1
    end = text.index("\n  }", start)
    entries = {}
    for number, line in enumerate(text[start:end].splitlines(), start=1):
        line = line.strip().rstrip(",")
        if not line:
            continue
        if not line.startswith('"'):
            raise ValueError(f"i18n.js ({lang} block, line {number}): cannot parse {line[:60]!r} — "
                             "each entry must be one line: \"key\": \"value\",")
        entries.update(json.loads("{" + line + "}"))
    return entries


def render(page: str, en: dict) -> str:
    head = (SRC / "partials" / "head.html").read_text(encoding="utf-8")
    foot = (SRC / "partials" / "foot.html").read_text(encoding="utf-8")
    body = (SRC / "pages" / f"{page}.html").read_text(encoding="utf-8")
    out = body.replace("{{> head}}", head).replace("{{> foot}}", foot)
    out = out.replace("@page", page)

    def fill(match):
        key = match.group(1)
        if key not in en:
            sys.exit(f"build error: key '{key}' used in {page}.html is missing from i18n.js (en)")
        value = en[key]
        return value if key.endswith("_html") else html.escape(value, quote=True)

    out = re.sub(r"\{\{([\w.\-]+)\}\}", fill, out)
    out = out.replace(f'data-nav="{page}"', f'data-nav="{page}" aria-current="page"')

    if page == "404":
        # The 404 page can be served from any URL depth, so it uses root-absolute paths.
        out = re.sub(r'(href|src)="(?!https?:|mailto:|#|/)', r'\1="/', out)
    return out


def main():
    en = load_dictionary("en")
    for src in sorted((SRC / "pages").glob("*.html")):
        page = src.stem
        (PUBLIC / f"{page}.html").write_text(render(page, en), encoding="utf-8")
        print(f"built public/{page}.html")


if __name__ == "__main__":
    main()
