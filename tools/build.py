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
DATA = PUBLIC / "assets" / "js" / "data.js"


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


def load_data() -> dict:
    """Read Lyazzat's lists (books, dramas, songs) from data.js — the part after '=' is plain JSON."""
    text = DATA.read_text(encoding="utf-8")
    body = text.split("window.SITE_DATA =", 1)[1].strip().rstrip(";")
    return json.loads(body)


def render_lists(data: dict) -> dict:
    """English HTML for the bookshelf, drama cards and playlist (JS re-labels them for kk/ru)."""
    esc = lambda s: html.escape(s, quote=True)
    books = "\n".join(
        f'            <li><button type="button" class="book b{i % 7} h{i % 4}" data-book="{i}" aria-describedby="book-detail">'
        f'<span class="book-title" data-book-title>{esc(b["title"]["en"])}</span></button></li>'
        for i, b in enumerate(data["books"]))
    dramas = "\n".join(
        f'            <li><button type="button" class="drama" data-drama="{i}" aria-pressed="false">'
        f'<span class="face front"><span class="d-no">{i + 1:02d}</span><span class="d-title" data-drama-title>{esc(d["title"]["en"])}</span>'
        f'<span class="d-year">{d["year"]}</span></span>'
        f'<span class="face back"><span class="d-en">{esc(d["title"]["en"])}</span>'
        f'<span class="d-meta"><span data-i18n="dramas.country">South Korea</span> · {d["year"]}</span></span></button></li>'
        for i, d in enumerate(data["dramas"]))
    songs = "\n".join(
        f'            <li><button type="button" data-track="{i}"{" aria-current=\"true\"" if i == 0 else ""}><span class="t-no">{i + 1:02d}</span>'
        f'<span class="t-title">{esc(s["title"])}</span><span class="t-artist">{esc(s["artist"])}</span></button></li>'
        for i, s in enumerate(data["songs"]))
    first = data["songs"][0]
    return {"{{#books}}": books, "{{#dramas}}": dramas, "{{#songs}}": songs,
            "{{#song.title}}": esc(first["title"]), "{{#song.artist}}": esc(first["artist"]),
            "{{#song.count}}": f"1 / {len(data['songs'])}"}


def render(page: str, en: dict, lists: dict | None = None) -> str:
    body = (SRC / "pages" / f"{page}.html").read_text(encoding="utf-8")
    # insert partials: {{> head}}, {{> foot}}, {{> kzmap}} …
    out = re.sub(r"\{\{> ([\w-]+)\}\}",
                 lambda m: (SRC / "partials" / f"{m.group(1)}.html").read_text(encoding="utf-8"), body)
    for key, value in (lists or render_lists(load_data())).items():
        out = out.replace(key, value)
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
    lists = render_lists(load_data())
    for src in sorted((SRC / "pages").glob("*.html")):
        page = src.stem
        (PUBLIC / f"{page}.html").write_text(render(page, en, lists), encoding="utf-8")
        print(f"built public/{page}.html")


if __name__ == "__main__":
    main()
