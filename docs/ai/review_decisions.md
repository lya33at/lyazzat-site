# Agentic review — verification and decisions

Every finding was checked by reading the code and, where possible, reproducing it in a test before deciding.

| # | Finding | Verified? | Decision | Evidence / reason |
|---|---|---|---|---|
| 1 | No-JS form sends data via GET | Yes — form had no `action`/`method`, so the browser default is a GET to the same URL with the fields in the query string | **Accepted** | Form hidden without JS + note with email (DEF-08); TC-13 now checks it |
| 2 | No-JS menu unreachable on phones | Yes — `.site-nav { display:none }` below 880 px with only a JS class to show it | **Accepted** | `.no-js` styles show the menu inline (DEF-09); TC-13 at 390 px |
| 3 | Focus order / tap outside | Yes — `<nav>` came before the toggle in the DOM; no outside-click handler existed | **Accepted** | Toggle moved before `<nav>`; outside-click closes (DEF-10); TC-07 extended |
| 4 | README / AGENTS.md / THIRD_PARTY.md missing | Partly — the three files were written while the review ran, so they exist; the OFL licence text was really missing | **Accepted in part** | Added `assets/fonts/OFL-Inter.txt` and `OFL-CormorantGaramond.txt` |
| 5 | Tests weaker than reported | Yes — `or True`, `content-length` = 0 on chunked responses, no body-text check | **Accepted** | All five sub-points fixed; TC-05 now checks that the Cyrillic-ext font files were loaded |
| 6 | Add HSTS with `max-age=31536000` | Yes, header was missing | **Corrected** | Added HSTS, but with `max-age=86400` (1 day), not 1 year: InfinityFree's free certificate must be renewed and a lapse with a 1-year HSTS would lock visitors out of the site for a year. Test server now sends all `.htaccess` headers; deployed check (MT-01 / `BASE_URL`) asserts HSTS |
| 7 | Long Cyrillic `mailto:` links | Yes — 1500 Cyrillic chars ≈ 9,000-char URL | **Accepted** | `maxlength=1000` + length check with translated error (DEF-11) |
| 8 | Inline styles force `'unsafe-inline'` | Yes — 8 attributes | **Accepted** | Utility classes; CSP is now `style-src 'self'`; TC-16 fails on any inline style/script |
| 9 | Duplicated, fragile i18n parser | Yes | **Accepted** | Tests import `tools/build.py`; parser raises an error on any unparsable line |
| 10 | Dead code | Yes | **Accepted** | Removed unused class, allow-list, wrong docstring |
| 11 | Print hides unrevealed sections | Yes | **Accepted** | Print CSS resets `.reveal` |
| 12 | Footer tap targets | Yes (≈24 px) | **Accepted** | 36 px min-height |
| 13 | Translation wording | Yes; checked against transcript: course is "Принципы программирования", "Объектно-ориентированное программирование и дизайн" (official RU name), "Исчисление" (official RU name) | **Accepted in part** | Used natural Russian "Математический анализ" and "проектирование" for readers, fixed the photo sentence, KK changed to "принциптері" to match EN/RU |
| 14 | Flash of English / SEO / `?lang=` overwrites choice | Yes, behaviour exists | **Rejected** | This is the documented trade-off of design decision DD-2. Scripts are at the end of `<body>` and run before first paint in tests (no visible flash in screenshots). Generating three copies of every page would triple the files to maintain and to check for a 5-page personal site; SEO is not a requirement. A shared `?lang=` link deliberately becomes the new choice — the visitor opened the site in that language. |
| 15 | Test portability | Yes | **Accepted in part** | Falls back to Playwright's bundled Chromium; `npm test` builds first; TC-16 fails if `public/` is out of date. Rewriting `results.md` on every run is kept on purpose — it is the test evidence. |

Summary: 11 accepted (fully or in part), 1 corrected (#6), 1 rejected (#14); #4 partly outdated, #13 and #15 partly accepted.
