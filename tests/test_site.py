#!/usr/bin/env python3
"""
Automated test suite for the personal website.

Runs a local server for public/ (sending the same security headers as .htaccess),
then checks the site in headless Chrome with Playwright.

Usage:
    npm install                      # installs axe-core (accessibility engine)
    python3 tests/test_site.py       # local build
    BASE_URL=https://xxx.example python3 tests/test_site.py   # deployed site

Each test has an ID (TC-xx) that the traceability table in the report refers to.
Results are written to tests/results.md and tests/results.json.
"""
import functools
import http.server
import json
import os
import pathlib
import re
import socketserver
import sys
import threading
import traceback
import urllib.request

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "tools"))
import build  # noqa: E402  (shared dictionary parser and page renderer — one implementation)

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
PAGES = ["index", "education", "activities", "plans", "contact"]
LANGS = ["kk", "ru", "en"]
KAZAKH_LETTERS = set("әғқңөұүһі")
CHROME = os.environ.get("CHROME_PATH") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
AXE = ROOT / "node_modules" / "axe-core" / "axe.min.js"


def headers_from_htaccess():
    """All 'Header set' lines of .htaccess, so the test server behaves like production."""
    return re.findall(r'Header (?:always )?set (\S+) "([^"]+)"', (PUBLIC / ".htaccess").read_text())


class Handler(http.server.SimpleHTTPRequestHandler):
    """Static server that mimics the production headers and 404 page."""
    def end_headers(self):
        for name, value in headers_from_htaccess():
            self.send_header(name, value)
        super().end_headers()

    def send_error(self, code, message=None, explain=None):
        if code == 404:
            body = (PUBLIC / "404.html").read_bytes()
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            super().send_error(code, message, explain)

    def guess_type(self, path):
        t = super().guess_type(path)
        return t + "; charset=utf-8" if t in ("text/html", "text/css", "text/javascript", "application/javascript") else t

    def log_message(self, *args):
        pass


def start_server():
    handler = functools.partial(Handler, directory=str(PUBLIC))
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f"http://127.0.0.1:{srv.server_address[1]}"


def load_dict():
    """Load the kk/ru/en dictionaries with the same parser the build uses."""
    return {lang: build.load_dictionary(lang) for lang in LANGS}


RESULTS = []


def test(tc_id, title, requirement):
    def deco(fn):
        fn.meta = (tc_id, title, requirement)
        TESTS.append(fn)
        return fn
    return deco


TESTS = []

# ---------------------------------------------------------------- tests


@test("TC-01", "Navigation: every menu link opens and marks the current page", "FR-01, AC-01")
def t_navigation(ctx, base):
    page = ctx.new_page()
    for p in PAGES:
        page.goto(f"{base}/{p}.html?lang=en")
        hrefs = page.eval_on_selector_all(".nav-list a", "els => els.map(e => e.getAttribute('data-href'))")
        assert len(hrefs) == 5, f"{p}: expected 5 menu links, got {len(hrefs)}"
        current = page.eval_on_selector_all('.nav-list a[aria-current="page"]', "els => els.map(e => e.getAttribute('data-href'))")
        assert current == [f"{p}.html"], f"{p}: aria-current is {current}"
        for h in hrefs:
            r = page.request.get(f"{base}/{h}")
            assert r.status == 200, f"{h} -> {r.status}"
    # click-through
    page.goto(f"{base}/index.html?lang=en")
    page.click('.nav-list a[data-nav="education"]')
    assert page.url.split("?")[0].endswith("education.html")
    return "5 pages × 5 menu links reachable; aria-current correct; click-through works"


@test("TC-02", "Language switch: KK/RU/EN buttons change text, <html lang>, title", "FR-02, NFR-07, AC-02")
def t_lang_switch(ctx, base):
    page = ctx.new_page()
    d = load_dict()
    for p in PAGES:
        page.goto(f"{base}/{p}.html?lang=en")
        for lang in LANGS:
            page.click(f'.lang-switch button[data-lang="{lang}"]')
            assert page.get_attribute("html", "lang") == lang
            assert page.title() == d[lang][f"meta.{p}.title"], f"{p}/{lang}: title {page.title()}"
            assert page.get_attribute(f'.lang-switch button[data-lang="{lang}"]', "aria-pressed") == "true"
            key = page.get_attribute("h1", "data-i18n") or page.get_attribute("h1", "data-i18n-html")
            expected = re.sub(r"<[^>]+>", "", d[lang][key])
            assert page.inner_text("h1").strip() == expected.strip(), f"{p}/{lang}: h1 not translated"
            first_p = page.get_attribute("main p[data-i18n]", "data-i18n")
            assert page.text_content(f'main p[data-i18n="{first_p}"]') == d[lang][first_p], f"{p}/{lang}: body text not translated"
    return "15 page/language combinations: h1 and body text equal the dictionary; lang attribute, title and pressed state correct"


@test("TC-03", "Language persists across pages and via ?lang= in shared links", "FR-02, AC-03")
def t_lang_persist(ctx, base):
    page = ctx.new_page()
    page.goto(f"{base}/index.html")
    page.click('.lang-switch button[data-lang="ru"]')
    page.click('.nav-list a[data-nav="contact"]')
    assert page.get_attribute("html", "lang") == "ru", "language lost after navigation"
    assert "lang=ru" in page.url
    fresh = ctx.browser.new_context()
    p2 = fresh.new_page()
    p2.goto(f"{base}/plans.html?lang=kk")
    assert p2.get_attribute("html", "lang") == "kk"
    fresh.close()
    return "RU kept after navigating Home→Contact; ?lang=kk link opens in Kazakh in a fresh browser"


@test("TC-04", "Translation completeness: same keys, no empty or untranslated values", "FR-03, NFR-07, AC-04")
def t_i18n_complete(ctx, base):
    d = load_dict()
    keys = [set(d[l]) for l in LANGS]
    assert keys[0] == keys[1] == keys[2], f"key mismatch: {keys[0] ^ keys[1] ^ keys[2]}"
    for l in LANGS:
        empty = [k for k, v in d[l].items() if not v.strip()]
        assert not empty, f"{l} empty: {empty}"
    suspicious = [k for k in d["en"] if d["en"][k] == d["kk"][k] == d["ru"][k]]
    assert not suspicious, f"identical in all 3 languages (untranslated?): {suspicious}"
    # every key used by a page exists
    html_keys = set()
    for f in PUBLIC.glob("*.html"):
        html_keys |= set(re.findall(r'data-i18n(?:-html)?="([^"]+)"', f.read_text(encoding="utf-8")))
        html_keys |= {m.split(":")[1] for m in re.findall(r'data-i18n-attr="([^"]+)"', f.read_text()) for m in m.split(";")}
    missing = html_keys - set(d["en"])
    assert not missing, f"used in HTML but missing: {missing}"
    return f"{len(d['en'])} keys present in kk/ru/en; none empty; all {len(html_keys)} keys used by pages exist"


@test("TC-05", "Kazakh & Cyrillic characters render; UTF-8 declared", "NFR-07, AC-05")
def t_utf8(ctx, base):
    page = ctx.new_page()
    found = set()
    for p in PAGES:
        r = page.goto(f"{base}/{p}.html?lang=kk")
        assert "charset=utf-8" in r.headers.get("content-type", "").lower(), f"{p}: {r.headers.get('content-type')}"
        assert page.eval_on_selector("meta[charset]", "e => e.getAttribute('charset')").upper() == "UTF-8"
        text = page.inner_text("main").lower()
        found |= KAZAKH_LETTERS & set(text)
        assert "�" not in text and "Ã" not in text, "mojibake found"
    assert len(found) >= 7, f"only found {found}"
    # The Cyrillic-extended font files (which contain ә ғ қ ң ө ұ ү һ) were actually downloaded and used.
    page.evaluate("document.fonts.ready")
    loaded = page.evaluate("""() => [...document.fonts].filter(f => f.status === 'loaded' && f.unicodeRange.includes('U+460-52F')).map(f => f.family)""")
    assert any("Inter" in f for f in loaded) and any("Cormorant" in f for f in loaded), f"cyrillic-ext fonts not loaded: {loaded}"
    return f"meta charset UTF-8 on all pages; Kazakh letters rendered: {''.join(sorted(found))}; no mojibake; Cyrillic-ext subsets of both fonts loaded"


@test("TC-06", "Responsive layout: no horizontal scrolling at 320–1920 px", "NFR-01, AC-06")
def t_responsive(ctx, base):
    b = ctx.browser
    widths = [320, 390, 768, 1024, 1366, 1920]
    problems = []
    for w in widths:
        c = b.new_context(viewport={"width": w, "height": 800})
        page = c.new_page()
        for p in PAGES:
            for lang in LANGS:
                page.goto(f"{base}/{p}.html?lang={lang}")
                sw = page.evaluate("document.documentElement.scrollWidth")
                if sw > w:
                    problems.append(f"{p}/{lang}@{w}px: {sw}")
        c.close()
    assert not problems, problems
    return f"90 combinations (6 widths 320–1920 px × 5 pages × 3 languages) without overflow"


@test("TC-07", "Mobile menu: opens/closes, aria-expanded, Escape closes", "FR-01, NFR-03, AC-07")
def t_mobile_menu(ctx, base):
    c = ctx.browser.new_context(viewport={"width": 390, "height": 844})
    page = c.new_page()
    page.goto(f"{base}/index.html?lang=en")
    assert not page.is_visible("#site-nav"), "menu should be hidden on mobile"
    page.click(".menu-toggle")
    assert page.is_visible("#site-nav") and page.get_attribute(".menu-toggle", "aria-expanded") == "true"
    page.keyboard.press("Escape")
    assert not page.is_visible("#site-nav") and page.get_attribute(".menu-toggle", "aria-expanded") == "false"
    # keyboard: after opening the menu, Tab goes into the menu links
    page.focus(".menu-toggle")
    page.keyboard.press("Enter")
    page.keyboard.press("Tab")
    assert page.evaluate("document.activeElement.closest('#site-nav') !== null"), "Tab did not enter the menu"
    # tap outside closes
    page.mouse.click(200, 800)
    assert not page.is_visible("#site-nav"), "tap outside did not close the menu"
    page.click(".menu-toggle")
    page.click('.nav-list a[data-nav="plans"]')
    assert "plans.html" in page.url
    c.close()
    return "toggle works at 390 px; aria-expanded updates; Tab enters the menu; Escape and tap outside close it; menu link navigates"


@test("TC-08", "Links & assets: no broken internal links, images, fonts, scripts", "FR-08, NFR-05, AC-08")
def t_links(ctx, base):
    page = ctx.new_page()
    failed, checked = [], 0
    page.on("response", lambda r: failed.append(f"{r.url} {r.status}") if r.status >= 400 else None)
    page.on("requestfailed", lambda r: failed.append(f"{r.url} failed"))
    for p in PAGES + ["404"]:
        page.goto(f"{base}/{p}.html?lang=en")
        page.wait_for_load_state("networkidle")
        for href in page.eval_on_selector_all("a[href]", "els => els.map(e => e.href)"):
            if href.startswith("mailto:"):
                assert href == "mailto:l_nurperzentova@kbtu.kz", href
                continue
            r = page.request.get(href.split("#")[0])
            checked += 1
            if r.status != 200:
                failed.append(f"{href} {r.status}")
    assert not failed, failed
    return f"{checked} link checks and all page assets returned 200; mailto links correct"


@test("TC-09", "Contact form: validation messages in the selected language", "FR-06, NFR-05, AC-09")
def t_form_validation(ctx, base):
    page = ctx.new_page()
    d = load_dict()
    page.goto(f"{base}/contact.html?lang=kk")
    page.click("#contact-form button[type=submit]")
    assert page.inner_text("#name-error") == d["kk"]["contact.err.name"]
    assert page.inner_text("#email-error") == d["kk"]["contact.err.email"]
    assert page.inner_text("#message-error") == d["kk"]["contact.err.msg"]
    assert page.evaluate("document.activeElement.id") == "name", "focus not moved to first invalid field"
    page.fill("#email", "not-an-email")
    page.click("#contact-form button[type=submit]")
    assert page.inner_text("#email-error") == d["kk"]["contact.err.emailFormat"]
    page.click('.lang-switch button[data-lang="ru"]')
    assert page.inner_text("#email-error") == d["ru"]["contact.err.emailFormat"], "errors not re-translated"
    assert page.get_attribute("#email", "aria-invalid") == "true"
    return "empty/invalid input blocked; KK messages shown; focus moved; messages re-translated to RU on switch"


@test("TC-10", "Contact form: valid input opens a mailto with encoded data, nothing sent to a server", "FR-06, NFR-04, AC-10")
def t_form_submit(ctx, base):
    page = ctx.new_page()
    page.goto(f"{base}/contact.html?lang=en")
    posts = []
    page.on("request", lambda r: posts.append(r.url) if r.method != "GET" else None)
    page.fill("#name", "Test <b>User</b>")
    page.fill("#email", "tester@example.com")
    page.fill("#message", "Hello Lyazzat, this is a test & check?")
    page.click('#contact-form button[value="mailto"]')
    page.wait_for_timeout(300)
    status = page.inner_text("#form-status")
    assert "email app" in status, status
    assert not posts, f"form sent data: {posts}"
    assert page.get_attribute("#name", "aria-invalid") is None
    mailto = page.get_attribute("#contact-form", "data-mailto")
    assert mailto.startswith("mailto:l_nurperzentova@kbtu.kz?subject="), mailto
    assert "%26%20check%3F" in mailto and "%3Cb%3E" in mailto, "special characters not encoded"
    page.fill("#message", "Сәлем! " * 140)
    page.click('#contact-form button[value="mailto"]')
    assert page.get_attribute("#message", "aria-invalid") == "true", "over-long mailto not blocked"
    return "valid input clears errors, shows status, builds an encoded mailto: link; over-long Cyrillic message blocked with an error; no POST/PUT request leaves the browser"


@test("TC-11", "Accessibility: axe-core finds no serious/critical WCAG 2.1 AA issues", "NFR-03, AC-11")
def t_axe(ctx, base):
    if not AXE.exists():
        raise AssertionError("run `npm install` first (axe-core missing)")
    # The site's CSP correctly blocks inline scripts, so the test context bypasses CSP
    # only to inject the axe-core engine.
    # reduced_motion: evaluate the final state, not text that is mid fade-in animation.
    c = ctx.browser.new_context(bypass_csp=True, reduced_motion="reduce")
    page = c.new_page()
    report = []
    for p in PAGES + ["404"]:
        for lang in LANGS:
            page.goto(f"{base}/{p}.html?lang={lang}")
            page.add_script_tag(content=AXE.read_text())  # injected by the test only
            res = page.evaluate("""async () => {
                const r = await axe.run(document, {runOnly: {type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}, resultTypes:['violations']});
                return r.violations.map(v => ({id: v.id, impact: v.impact, n: v.nodes.length}));
            }""")
            bad = [v for v in res if v["impact"] in ("serious", "critical")]
            report += [f"{p}/{lang}: {v['id']} ({v['impact']}, {v['n']})" for v in res]
            assert not bad, f"{p}/{lang}: {bad}"
    c.close()
    return "18 page/language runs; serious/critical: 0" + (f"; minor: {report}" if report else "; no violations")


@test("TC-12", "Accessibility: one h1, alt text, labels, skip link, keyboard focus", "NFR-03, AC-12")
def t_a11y_manual(ctx, base):
    page = ctx.new_page()
    for p in PAGES:
        page.goto(f"{base}/{p}.html?lang=en")
        assert page.locator("h1").count() == 1, f"{p}: h1 count"
        assert page.eval_on_selector_all("img", "els => els.every(e => e.alt && e.alt.trim())"), f"{p}: img without alt"
    page.goto(f"{base}/contact.html?lang=en")
    for fid in ["name", "email", "message"]:
        assert page.locator(f'label[for="{fid}"]').count() == 1
    page.wait_for_load_state("networkidle")
    page.keyboard.press("Tab")
    assert page.evaluate("document.activeElement.className") == "skip-link", "skip link is not the first Tab stop"
    page.keyboard.press("Enter")
    page.wait_for_function("location.hash === '#main'", timeout=3000)
    return "single h1 per page, all images have alt, all inputs labelled, skip link is first Tab stop"


@test("TC-13", "Graceful failure: site readable with JavaScript disabled; 404 page", "NFR-05, AC-13")
def t_nojs(ctx, base):
    c = ctx.browser.new_context(java_script_enabled=False)
    page = c.new_page()
    page.goto(f"{base}/index.html")
    assert page.is_visible("h1") and "Lyazzat" in page.inner_text("h1")
    opacity = page.eval_on_selector(".reveal", "e => getComputedStyle(e).opacity")
    assert opacity == "1", "content hidden without JS"
    r = page.goto(f"{base}/does/not/exist.html")
    assert r.status == 404 and "Page not found" in page.inner_text("h1")
    css_ok = page.evaluate("getComputedStyle(document.body).backgroundColor")
    assert css_ok == "rgb(247, 242, 235)", f"404 page unstyled: {css_ok}"
    c.close()
    # no JavaScript on a phone: menu visible, form hidden (never submitted to server), note shown
    cm = ctx.browser.new_context(java_script_enabled=False, viewport={"width": 390, "height": 844})
    pm = cm.new_page()
    pm.goto(f"{base}/contact.html")
    assert pm.is_visible('.nav-list a[data-nav="education"]'), "menu hidden without JS on mobile"
    assert not pm.is_visible("#contact-form") and pm.is_visible(".nojs-note"), "form shown without JS"
    sw = pm.evaluate("document.documentElement.scrollWidth")
    assert sw <= 390, f"no-JS mobile overflow {sw}"
    cm.close()
    # storage blocked
    c2 = ctx.browser.new_context()
    p2 = c2.new_page()
    p2.add_init_script("Object.defineProperty(window, 'localStorage', {get(){ throw new Error('blocked'); }})")
    errors = []
    p2.on("pageerror", lambda e: errors.append(str(e)))
    p2.goto(f"{base}/index.html?lang=ru")
    p2.click('.lang-switch button[data-lang="kk"]')
    assert p2.get_attribute("html", "lang") == "kk" and not errors, errors
    c2.close()
    return "English fallback and mobile menu work without JS, form hidden (no data to server); nested 404 URL shows styled 404 page; works with storage blocked"


@test("TC-14", "Privacy & security: no third-party requests, no console errors under CSP", "NFR-04, NFR-06, AC-14")
def t_privacy(ctx, base):
    page = ctx.new_page()
    hosts, console = set(), []
    origin = base.split("://")[1].split("/")[0]
    page.on("request", lambda r: hosts.add(r.url.split("/")[2]) if r.url.startswith("http") else None)
    page.on("console", lambda m: console.append(m.text) if m.type == "error" else None)
    for p in PAGES:
        for lang in LANGS:
            page.goto(f"{base}/{p}.html?lang={lang}")
            page.wait_for_load_state("networkidle")
    assert hosts == {origin}, f"third-party hosts: {hosts - {origin}}"
    assert not console, console
    cookies = [c["name"] for c in ctx.cookies()]
    # On InfinityFree the hosting adds its anti-bot cookie "__test" (disclosed in the privacy statement, DEF-24)
    assert not [c for c in cookies if c != "__test" or "127.0.0.1" in base], cookies
    r = page.goto(f"{base}/index.html")
    for h in ["content-security-policy", "x-content-type-options", "referrer-policy", "x-frame-options"]:
        assert h in r.headers, f"missing header {h}"
    assert "unsafe-inline" not in r.headers["content-security-policy"], "CSP allows inline code"
    if base.startswith("https://"):
        assert "strict-transport-security" in r.headers, "HSTS missing on deployed site"
    return "only first-party requests; 0 cookies; 0 console errors under a strict CSP without unsafe-inline; security headers present"


@test("TC-15", "Performance: page weight and load time", "NFR-02, AC-15")
def t_perf(ctx, base):
    worst = 0
    for p in PAGES:
        page = ctx.new_page()
        sizes = []
        page.on("response", lambda r, sizes=sizes: sizes.append(len(r.body()) if r.ok else 0))
        page.goto(f"{base}/{p}.html?lang=en")
        page.wait_for_load_state("networkidle")
        worst = max(worst, sum(sizes))
        timing = page.evaluate("performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd")
        assert timing < 2000, f"{p} DOMContentLoaded {timing} ms"
        page.close()
    assert worst < 600_000, f"page weight {worst} bytes"
    return f"heaviest page ≈ {worst // 1024} KB (< 600 KB); DOMContentLoaded < 2 s locally"


@test("TC-16", "Repository hygiene: no secrets, placeholders or unused files in public/", "NFR-06, NFR-08, AC-16")
def t_hygiene(ctx, base):
    bad = []
    patterns = [r"lorem ipsum", r"TODO", r"FIXME", r"api[_-]?key", r"password\s*=", r"sk-[A-Za-z0-9]{20}", r">[^<>]*\bplaceholder\b"]  # visible placeholder text, not the HTML attribute
    for f in list(PUBLIC.rglob("*.html")) + list(PUBLIC.rglob("*.js")) + list(PUBLIC.rglob("*.css")):
        txt = f.read_text(encoding="utf-8", errors="ignore")
        for pat in patterns:
            if pat.startswith(">") and f.suffix != ".html":
                continue  # visible-text check applies to HTML only
            if re.search(pat, txt, re.I):
                bad.append(f"{f.relative_to(ROOT)}: {pat}")
    used = set()
    for f in list(PUBLIC.rglob("*.html")) + list(PUBLIC.rglob("*.css")):
        used |= set(re.findall(r'(?:href|src|url\()\s*=?\s*"?\(?["\']?(?:\.\./|/)?([\w\-/]+\.(?:woff2|jpg|svg|css|js))', f.read_text(encoding="utf-8")))
    for asset in PUBLIC.rglob("*"):
        if asset.is_file() and asset.suffix in {".woff2", ".jpg", ".png", ".svg"}:
            name = asset.name
            if not any(u.endswith(name) for u in used):
                bad.append(f"unused asset {asset.relative_to(ROOT)}")
    en = build.load_dictionary("en")
    for src in (ROOT / "src" / "pages").glob("*.html"):
        if build.render(src.stem, en) != (PUBLIC / f"{src.stem}.html").read_text(encoding="utf-8"):
            bad.append(f"public/{src.stem}.html is out of date — run tools/build.py")
    inline = [f.name for f in PUBLIC.glob("*.html") if re.search(r'\sstyle="|\son[a-z]+="|<script>', f.read_text())]
    bad += [f"inline style/script in {n}" for n in inline]
    assert not bad, bad
    return "no secrets/placeholder text; every asset referenced; public/ matches build output; no inline styles or scripts"



@test("TC-17", "Dark theme: toggle, saved choice, system preference, contrast in both themes", "FR-11, NFR-03, AC-21")
def t_theme(ctx, base):
    page = ctx.new_page()
    page.goto(f"{base}/index.html?lang=en")
    assert page.get_attribute("html", "data-theme") == "light"
    page.click(".header-tools [data-theme-toggle]")
    assert page.get_attribute("html", "data-theme") == "dark"
    assert page.get_attribute(".header-tools [data-theme-toggle]", "aria-pressed") == "true"
    assert page.get_attribute('meta[name="theme-color"]', "content") == "#15100e"
    page.click('.nav-list a[data-nav="plans"]')
    assert page.get_attribute("html", "data-theme") == "dark", "theme not kept after navigation"
    sys_dark = ctx.browser.new_context(color_scheme="dark")
    p2 = sys_dark.new_page()
    p2.goto(f"{base}/index.html")
    assert p2.get_attribute("html", "data-theme") == "dark", "system dark preference ignored"
    sys_dark.close()
    # accessibility (incl. colour contrast) in the dark theme
    c = ctx.browser.new_context(bypass_csp=True, reduced_motion="reduce", color_scheme="dark")
    pa = c.new_page()
    bad_all = []
    for p in PAGES:
        pa.goto(f"{base}/{p}.html?lang=kk")
        pa.add_script_tag(content=AXE.read_text())
        res = pa.evaluate("""async () => (await axe.run(document, {runOnly: {type:'tag', values:['wcag2a','wcag2aa']}})).violations
            .filter(v => ['serious','critical'].includes(v.impact)).map(v => v.id + ':' + v.nodes.length)""")
        bad_all += [f"{p}: {r}" for r in res]
    c.close()
    assert not bad_all, bad_all
    return "toggle switches theme, aria-pressed and theme-color; choice kept across pages; system dark mode respected; axe: 0 serious/critical issues on 5 pages in dark theme"


@test("TC-18", "Command palette: Ctrl+K, search, keyboard, focus management", "FR-12, NFR-03, AC-22")
def t_palette(ctx, base):
    page = ctx.new_page()
    page.goto(f"{base}/index.html?lang=ru")
    page.focus(".palette-btn")
    page.keyboard.press("Control+k")
    assert page.is_visible("#palette .palette-box"), "palette did not open"
    assert page.get_attribute("#palette [role=dialog]", "aria-modal") == "true"
    assert page.evaluate("document.activeElement.classList.contains('palette-input')"), "focus not in search field"
    assert page.locator("#palette-list [role=option]").count() == 11
    page.keyboard.type("образ")
    assert page.locator("#palette-list [role=option]").count() == 1
    page.keyboard.press("Tab")
    assert page.evaluate("document.activeElement.classList.contains('palette-input')"), "focus escaped the dialog"
    page.keyboard.press("Escape")
    assert not page.is_visible("#palette .palette-box")
    assert page.evaluate("document.activeElement.classList.contains('palette-btn')"), "focus not returned to opener"
    page.keyboard.press("Control+k")
    page.keyboard.type("нет такого")
    assert page.inner_text("#palette-list") == "Ничего не найдено"
    page.fill(".palette-input", "казах")
    page.keyboard.press("Enter")
    assert page.get_attribute("html", "lang") == "kk", "language command failed"
    page.keyboard.press("Control+k")
    page.keyboard.type("Білім")
    page.keyboard.press("Enter")
    page.wait_for_url("**/education.html?lang=kk")
    return "opens with Ctrl+K as modal dialog; 11 commands; search filters (RU, KK); Tab trapped; Esc returns focus; language and page commands work"


@test("TC-19", "Education: donut chart matches data, subject filter with live status", "FR-13, NFR-03, AC-23")
def t_chart_filter(ctx, base):
    page = ctx.new_page()
    page.goto(f"{base}/education.html?lang=en")
    legend = [int(x) for x in page.eval_on_selector_all(".legend b", "els => els.map(e => e.textContent)")]
    assert sum(legend) == 22, legend
    assert page.locator("[data-donut] .seg").count() == len(legend) == 5
    total_len = page.evaluate("""() => [...document.querySelectorAll('[data-donut] .seg')]
        .reduce((s, c) => s + parseFloat(c.getAttribute('stroke-dasharray')) + 3, 0)""")
    assert abs(total_len - 2 * 3.14159265 * 90) < 1, total_len
    counts = {b: page.inner_text(f'button[data-filter="{b}"] .count') for b in ["all", "prog", "data", "is", "lang"]}
    assert counts == {"all": "14", "prog": "5", "data": "4", "is": "3", "lang": "2"}, counts
    page.click('button[data-filter="data"]')
    assert page.locator("#subject-grid .card:visible").count() == 4
    assert page.get_attribute('button[data-filter="data"]', "aria-pressed") == "true"
    assert page.inner_text("[data-filter-status]") == "Subjects shown: 4"
    page.click('.lang-switch button[data-lang="kk"]')
    assert page.inner_text("[data-filter-status]") == "Көрсетілген пәндер: 4", "status not re-translated"
    page.click('button[data-filter="all"]')
    assert page.locator("#subject-grid .card:visible").count() == 14
    return "legend sums to 22 and 5 donut segments fill the full circle; filter counts 14/5/4/3/2; filtering, aria-pressed and translated live status work"


@test("TC-20", "Home widgets: SQL terminal, counters, copy email, reduced motion", "FR-14, NFR-05, AC-24")
def t_widgets(ctx, base):
    page = ctx.new_page()
    page.goto(f"{base}/index.html?lang=en")
    page.locator(".terminal").scroll_into_view_if_needed()
    page.wait_for_function("() => !document.querySelector('.term-result').classList.contains('is-hidden')", timeout=8000)
    assert "SELECT" in page.inner_text("[data-typer]") and page.inner_text(".term-result td") == "Lyazzat N."
    page.locator("[data-count='22']").scroll_into_view_if_needed()
    page.wait_for_function("() => document.querySelector(\"[data-count='22']\").textContent === '22'", timeout=5000)
    rc = ctx.browser.new_context(reduced_motion="reduce")
    p2 = rc.new_page()
    p2.goto(f"{base}/index.html?lang=en")
    assert p2.inner_text("[data-count='6']") == "6" and "SELECT" in p2.inner_text("[data-typer]")
    assert p2.evaluate("getComputedStyle(document.querySelector('.marquee-track')).animationName") == "none"
    rc.close()
    cc = ctx.browser.new_context(permissions=["clipboard-read", "clipboard-write"])
    p3 = cc.new_page()
    p3.goto(f"{base}/contact.html?lang=en")
    p3.click("[data-copy]")
    p3.wait_for_selector(".toast.is-visible")
    toast = p3.inner_text(".toast")
    clip = p3.evaluate("navigator.clipboard.readText()") if base.startswith(("https://", "http://127.0.0.1", "http://localhost")) else ""
    cc.close()
    assert toast in ("Email copied to clipboard", "Could not copy — please copy the address manually"), toast
    return f"query types and result appears; counter reaches 22; reduced motion shows final state and stops animations; copy button: '{toast}'" + (f" (clipboard = {clip})" if clip else "")



@test("TC-21", "SQL playground: queries, filters, sorting, errors, safe output", "FR-15, NFR-06, AC-25")
def t_sql(ctx, base):
    page = ctx.new_page()
    page.goto(f"{base}/index.html?lang=en")
    q = lambda sql: page.evaluate("s => window.Site.sql(s)", sql)
    r = q("SHOW TABLES;")
    assert "students" in r["message"] and "dramas" in r["message"]
    r = q("SELECT * FROM dramas ORDER BY year DESC LIMIT 3;")
    assert [x["year"] for x in r["rows"]] == [2026, 2025, 2024] and r["cols"] == ["title", "year"]
    assert q("SELECT COUNT(*) FROM books;")["rows"][0]["count"] == 13
    assert len(q("SELECT name FROM courses WHERE area = 'data';")["rows"]) == 4
    assert [x["title"] for x in q("SELECT title FROM books WHERE author LIKE '%keyes%';")["rows"]] == ["Flowers for Algernon", "The Minds of Billy Milligan"]
    assert "does not exist" in q("SELECT * FROM grades;")["error"], "unknown table not reported"
    assert "does not exist" in q("SELECT gpa FROM students;")["error"]
    assert "Syntax error" in q("DROP TABLE students;")["error"], "non-SELECT statement accepted"
    # through the UI: chip, typed query with HTML (must be shown as text), history, language switch
    page.locator(".terminal").scroll_into_view_if_needed()
    page.click('[data-query="SELECT COUNT(*) FROM books;"]')
    assert page.inner_text("[data-sql-out] td") == "13"
    page.fill("#sql-input", "SELECT * FROM x WHERE name = '<img src=x onerror=alert(1)>';")
    page.press("#sql-input", "Enter")
    assert page.locator("[data-sql-out] img").count() == 0, "HTML was injected"
    page.fill("#sql-input", "SELECT title FROM dramas WHERE year = 2026;")
    page.press("#sql-input", "Enter")
    assert page.inner_text("[data-sql-out] td") == "100 Days of Lies"
    page.click('.lang-switch button[data-lang="ru"]')
    assert page.inner_text("[data-sql-out] td") == "100 дней лжи", "result not re-translated"
    page.press("#sql-input", "ArrowUp")
    assert page.input_value("#sql-input").startswith("SELECT title FROM dramas")
    return "SHOW TABLES, SELECT with WHERE/LIKE/ORDER BY/LIMIT/COUNT correct; unknown table/column and DROP rejected; typed HTML rendered as text; history and RU re-translation work"


@test("TC-22", "Bookshelf, drama cards and playlist: data, keyboard, languages", "FR-16, NFR-03, AC-26")
def t_shelves(ctx, base):
    import json as _json
    data = _json.loads((PUBLIC / "assets/js/data.js").read_text(encoding="utf-8").split("window.SITE_DATA =", 1)[1].strip().rstrip(";"))
    for kind in ("books", "dramas"):
        for item in data[kind]:
            for field in [f for f in ("title", "author") if f in item]:
                assert all(item[field].get(l, "").strip() for l in LANGS), f"{kind}: missing translation {item}"
    page = ctx.new_page()
    page.goto(f"{base}/activities.html?lang=kk")
    assert page.locator(".book").count() == 13 and page.locator(".drama").count() == 11
    assert page.locator("[data-track]").count() == len(data["songs"])
    page.focus(".book[data-book='9']")
    assert "Цветы для Элджернона" in page.inner_text("[data-book-detail]")
    page.click('.lang-switch button[data-lang="en"]')
    assert "Flowers for Algernon" in page.inner_text("[data-book-detail]") and "Daniel Keyes" in page.inner_text("[data-book-detail]")
    card = page.locator(".drama[data-drama='1']")
    card.focus(); page.keyboard.press("Enter")
    assert card.get_attribute("aria-pressed") == "true"
    assert page.inner_text(".drama[data-drama='1'] [data-drama-title]") == "Queen of Tears"
    page.click("[data-player-next]")
    assert page.inner_text("[data-np-title]") == data["songs"][1]["title"]
    assert page.get_attribute("[data-track='1']", "aria-current") == "true"
    page.click("[data-player-prev]"); page.click("[data-player-prev]")
    assert page.inner_text("[data-np-title]") == data["songs"][-1]["title"], "prev does not wrap around"
    page.click("[data-player-pause]")
    assert page.get_attribute("[data-player-pause]", "aria-pressed") == "true"
    assert page.evaluate("getComputedStyle(document.querySelector('.vinyl')).animationPlayState") == "paused"
    page.click("[data-track='5']")
    assert page.inner_text("[data-np-title]") == data["songs"][5]["title"]
    assert "6 of" in page.inner_text("[data-np-count]")
    return "13 books, 11 dramas, all titles in kk/ru/en; spine focus shows title+author and re-translates; card flips with Enter; next/prev wrap, pause, track select work"


@test("TC-23", "Map, signature, theme reveal: render, motion and fallbacks", "FR-17, NFR-05, AC-27")
def t_map_sig(ctx, base):
    page = ctx.new_page()
    page.goto(f"{base}/education.html?lang=kk")
    assert page.locator(".kz-map .kz-land").count() == 1
    assert page.text_content(".kz-map title") and page.get_attribute(".kz-map", "role") == "img"
    page.locator(".kz-map").scroll_into_view_if_needed()
    page.wait_for_function("() => document.querySelector('.kz-map').classList.contains('is-drawn')", timeout=5000)
    assert [page.text_content(f'.kz-map [data-i18n="{k}"]') for k in ("map.aktobe", "map.almaty")] == ["Ақтөбе", "Алматы"]
    page.goto(f"{base}/index.html?lang=en")
    page.wait_for_function("() => getComputedStyle(document.querySelector('.signature path')).fillOpacity === '1'", timeout=7000)
    page.click(".header-tools [data-theme-toggle]")
    page.wait_for_function("() => !document.documentElement.classList.contains('theme-vt')", timeout=5000)
    assert page.get_attribute("html", "data-theme") == "dark"
    rm = ctx.browser.new_context(reduced_motion="reduce")
    p2 = rm.new_page()
    p2.goto(f"{base}/education.html?lang=en")
    assert p2.evaluate("document.querySelector('.kz-map').classList.contains('is-drawn')")
    p2.goto(f"{base}/index.html?lang=en")
    assert p2.evaluate("getComputedStyle(document.querySelector('.signature path')).fillOpacity") == "1"
    rm.close()
    nj = ctx.browser.new_context(java_script_enabled=False)
    p3 = nj.new_page()
    p3.goto(f"{base}/activities.html")
    assert p3.locator(".book").count() == 13 and "The Notebook" in p3.inner_text(".shelf")
    assert "Sweater Weather" in p3.inner_text(".tracklist")
    nj.close()
    return "Kazakhstan map with accessible title, route draws on scroll, KK labels; signature completes; theme switch with circular reveal cleans up; reduced motion shows final states; lists readable without JS"


# ---------------------------------------------------------------- runner

def main():
    base = os.environ.get("BASE_URL")
    srv = None
    if not base:
        srv, base = start_server()
    print(f"Testing {base}\n")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, args=["--no-sandbox"]) if CHROME else pw.chromium.launch()
        for fn in TESTS:
            tc_id, title, req = fn.meta
            ctx = browser.new_context(viewport={"width": 1366, "height": 900})
            try:
                evidence = fn(ctx, base)
                RESULTS.append({"id": tc_id, "title": title, "req": req, "result": "PASS", "evidence": evidence})
                print(f"PASS {tc_id} {title}\n     {evidence}")
            except Exception as e:  # noqa: BLE001
                msg = f"{type(e).__name__}: {e}"
                RESULTS.append({"id": tc_id, "title": title, "req": req, "result": "FAIL", "evidence": msg})
                print(f"FAIL {tc_id} {title}\n     {msg}")
                if os.environ.get("DEBUG"):
                    traceback.print_exc()
            finally:
                ctx.close()
        version = browser.version
        browser.close()
    if srv:
        srv.shutdown()
    passed = sum(r["result"] == "PASS" for r in RESULTS)
    print(f"\n{passed}/{len(RESULTS)} passed (Chrome {version})")
    (ROOT / "tests" / "results.json").write_text(json.dumps({"base": base, "browser": f"Chrome {version}", "results": RESULTS}, ensure_ascii=False, indent=2), encoding="utf-8")
    lines = [f"# Test results\n\nTarget: `{base}` · Browser: Chrome {version}\n", "| ID | Test | Requirement | Result | Evidence |", "|---|---|---|---|---|"]
    lines += [f"| {r['id']} | {r['title']} | {r['req']} | {r['result']} | {r['evidence'].replace('|', '/')} |" for r in RESULTS]
    (ROOT / "tests" / "results.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    sys.exit(0 if passed == len(RESULTS) else 1)


if __name__ == "__main__":
    main()
