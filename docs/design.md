# Software design (T3)

## 1. Architecture
A **static multi-page website** with client-side internationalisation.

```
Browser ──HTTPS──> InfinityFree Apache (.htaccess: HTTPS redirect, CSP, 404)
                     └── htdocs/ = public/
                          ├─ 6 HTML pages (generated once by tools/build.py)
                          ├─ assets/js/i18n.js   (content: kk / ru / en dictionary)
                          ├─ assets/js/theme.js  (theme before first paint)
                          ├─ assets/js/main.js   (core: languages, menu, form)
                          ├─ assets/js/data.js   (Lyazzat's books, dramas, songs — JSON body)
                          ├─ assets/js/features.js (interactive features)
                          ├─ assets/css/style.css(presentation)
                          └─ assets/fonts, assets/img
```
There is no server-side code, database or login. All logic runs in the visitor's browser.

## 2. Page and component structure
- **Pages:** Home, Education, Beyond study, Plans & skills, Contact, 404 (see `diagrams/sitemap.mmd`).
- **Shared components:** header (brand, menu, language switcher, mobile menu toggle) and footer (privacy link, email)
  are written once in `src/partials/` and inserted into every page by `tools/build.py`.
- **Reusable CSS components:** `.card` (with mouse spotlight), `.bento`, `.terminal`, `.timeline`, `.roadmap`, `.donut` + `.legend`, `.filters`, `.tags`, `.callout`, `.btn`, `.icon-btn`, `.palette`, `.toast`, `.marquee`, `.section-title`.
- **JavaScript modules (v2):** `theme.js` (runs in `<head>`, sets `data-theme` before paint), `main.js` (core: i18n, menu, form; exposes a tiny `window.Site` API and fires a `site:lang` event), `features.js` (12 independent features: toast, theme toggle, scroll progress/back-to-top/timeline, staggered reveal, headline split, counters, SQL typer, spotlight + tilt, donut chart, subject filter, copy + counter, command palette).
- Class/component diagram: `diagrams/components.mmd`; use-case diagram: `diagrams/usecase.mmd`.

## 3. Navigation
Five-item menu on every page with `aria-current="page"` on the current item. Below 880 px it collapses into a
toggle button (`aria-expanded`, Escape closes it). A skip link is the first focusable element. Every page has a
footer link to the privacy statement. Unknown URLs go to `404.html` (Apache `ErrorDocument`).

## 4. Language-switching mechanism
(sequence diagram: `diagrams/sequence_language.mmd`)
1. Each translatable element has a key: `data-i18n` (text), `data-i18n-html` (trusted inline markup),
   `data-i18n-attr="alt:key;aria-label:key"` (attributes).
2. `main.js` chooses the language: `?lang=` in the URL → saved choice in `localStorage` → browser language → English.
3. `applyLang()` replaces texts, `<html lang>`, `<title>`, meta description, `aria-pressed` on the buttons and
   re-translates visible form errors.
4. Internal links get `?lang=xx`, so the language is kept when moving between pages and in shared links.
5. Without JavaScript the page still shows complete English text (inserted at build time).

## 5. Storage approach
- **Content:** one JavaScript dictionary file (`i18n.js`), no database. 171 keys × 3 languages.
- **Visitor data:** only the language choice in `localStorage` (wrapped in `try/catch`, so blocked storage does not break the site). No cookies.
- **Contact messages:** not stored — the form builds a `mailto:` link and the visitor's own email app sends it.
- **Source backup:** git repository (GitHub) + tagged release archive.

## 6. Design decisions and trade-offs
| # | Decision | Alternatives considered | Why | Trade-off |
|---|---|---|---|---|
| DD-1 | **Plain HTML/CSS/JS, no framework** | React/Vite, Tailwind, Bootstrap | Works on free InfinityFree without Node; fast; every line can be explained at the demo | More manual CSS; no component system → solved with a tiny build script for header/footer |
| DD-2 | **One dictionary + client-side switching** (`i18n.js`) | Three copies of every page (`/kk/`, `/ru/`, `/en/`); PHP `include` per language | One source of truth: a page change is made once; switching is instant; easy completeness test (TC-04) | Search engines index mainly the English fallback; text depends on JS (mitigated: full English without JS) |
| DD-3 | **`mailto:` contact form instead of server email** | PHP `mail()`, third-party form service (Formspree) | InfinityFree free plan does not allow PHP mail; third-party services would send visitor data elsewhere | Visitor needs an email app; message is not delivered automatically → email address also shown directly |
| DD-4 | **Self-hosted fonts with Cyrillic-ext subsets** | Google Fonts CDN, system fonts only | Guarantees Kazakh letters (ә ғ қ ң ө ұ ү һ і); no third-party requests (privacy, CSP) | +≈280 KB of font files in the repository (only needed subsets load per page) |
| DD-5 | **Build step only for the shared header/footer** (`tools/build.py`) | Copy-paste header into 6 files; PHP includes | Menu defined once; output is still plain HTML for any host | Developer must remember to run the build after editing `src/` (documented in README/AGENTS.md) |

| DD-6 | **Dark theme with CSS custom properties + `data-theme` set by a tiny blocking script in `<head>`** | `prefers-color-scheme` media query only; separate dark stylesheet | One set of components, two token sets; the user can override the system; no flash of the wrong theme; works under CSP (external file, no inline script) | One extra small request in `<head>` that blocks rendering for < 1 ms |
| DD-7 | **Interactive features in a separate `features.js`, progressive enhancement** | Put everything in `main.js`; a UI library (GSAP, Chart.js) | Core content and navigation never depend on the effects; each feature is isolated and testable; no third-party code (privacy, CSP, explainability); the donut chart is ~40 lines of SVG code | More hand-written code than with a library; effects must be re-checked for reduced motion and no-JS (TC-13, TC-20) |

| DD-8 | **Personal lists in `data.js` (JSON body), rendered into HTML at build time and re-labelled by JS** | Hard-code lists in HTML; load JSON with `fetch` | One source for shelf, cards, playlist and SQL tables; English lists readable without JS; `fetch` would fail when opening files locally and adds a request | Build step must run after editing data (TC-16 checks `public/` is up to date) |
| DD-9 | **Own mini SQL interpreter (regex grammar, read-only)** instead of a real database (sql.js/SQLite WASM) | sql.js (≈1 MB WASM), server-side database | Tiny (~80 lines), safe (only SELECT/SHOW/HELP on in-memory data, output via `textContent`), works on free static hosting and under the CSP | Supports a subset of SQL only (no JOIN/GROUP BY) — documented in HELP |

## 7. Reuse and licences
Reused: Inter and Cormorant Garamond fonts (OFL-1.1); Kazakhstan outline from Natural Earth (public domain) via
the `world-atlas` package (ISC), simplified to one SVG path at build time; the signature is the word "Lyazzat"
set in Great Vibes (OFL-1.1) and converted to an SVG path. Dev-only: axe-core (MPL-2.0), Playwright (Apache-2.0),
Mermaid CLI (MIT). No copied code, templates or images. Details: `THIRD_PARTY.md`.

## 8. Visual design (v2, after teacher feedback)
Warm "editorial" palette (paper `#f7f2eb`, ink `#2b211c`, terracotta accent `#9b4a34`, contrast 5.5:1 on the background),
serif headings (Cormorant Garamond) + sans-serif body (Inter), arch-shaped portrait frame, card grid, subtle
fade-in animations disabled for users who prefer reduced motion.
Version 2 adds: animated "aurora" gradient and film-grain texture, word-by-word headline animation, floating
data chips around the portrait, a rotating marquee band, bento grid, terminal-style cards, a donut chart,
numbered roadmap, cursor spotlight on cards, 3-D tilt on the portrait, a dark theme (paper `#15100e`, accent
`#eb9b7f`), a command palette and smooth cross-page View Transitions. All motion is disabled with
`prefers-reduced-motion`, and every effect is decorative: content stays readable without JavaScript. Inspired by the restrained layouts of the
reference sites (karpathy.ai, lexfridman.com, mihaileric.com) without copying them.
