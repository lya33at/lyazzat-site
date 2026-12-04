# Agentic code review — complete response

Tool: Claude (claude.ai session), review run by a separate Claude Opus 5.5 sub-agent that had not seen the code
being written (read-only access to the repository). Date: 2026-12-04. Prompt: `docs/ai/review_prompt.md`.
Reviewed state: commit `94304e3` plus the documentation files that were being written at the same time.

---

I reviewed the code as `docs/ai/review_prompt.md` asks and did not change any files. I read the requirements, all of `src/` and `public/`, `tools/build.py`, `tests/test_site.py`, `.htaccess`, `package.json` and the test results. I also rendered every page with `build.py` in memory, without writing anything, and all 6 come out identical to the files in `public/`, so `public/` is up to date. I did not run the Playwright tests.

The two most serious problems are both on the no-JavaScript path, which the tests barely check: the contact form sends visitors' data to the server, and on phones the menu cannot be opened.

1. **HIGH: `src/pages/contact.html:16` (`public/contact.html:56`). With JavaScript off, the form sends the visitor's data to the server.**
   - **What is wrong:** `<form id="contact-form" class="form" novalidate>` has no `action` and no `method`. Without JS, pressing the button does a normal GET to `contact.html?name=…&email=…&message=…`. Because of `novalidate`, empty fields are sent too.
   - **Why it matters:** The name, email and message reach InfinityFree, end up in its access logs and stay in browser history. That breaks NFR-04 ("form data never sent to a server") and the site's own privacy statement (`privacy.3`, "The contact form does not send data to any server"). AC-13 requires the site to work without JS, so this path is in scope. TC-13 never submits the form with JS off.
   - **Fix:** Hide the form when JS is off and point people to the email link instead: `.no-js #contact-form { display:none }` plus a short `.no-js`-only note. Another option is a real fallback: `action="mailto:l_nurperzentova@kbtu.kz" method="post" enctype="text/plain"` (the CSP already allows `form-action mailto:`). Add a TC-13 check that no request carrying a query string is made after submitting with JS off.

2. **HIGH: `public/assets/css/style.css:172-180` and `src/partials/head.html:9-25`. With JavaScript off, the menu is unreachable on small screens.**
   - **What is wrong:** At 880 px wide or less, `.site-nav { display:none }` applies, and only the JS-driven `.is-open` class shows it. There is no `.no-js` override.
   - **Why it matters:** A phone user without JS gets no navigation at all, and the "Menu" and ҚАЗ/РУС/ENG buttons are on screen but do nothing. This breaks FR-01 and NFR-05. TC-13 runs at 1366 px only, so it misses this.
   - **Fix:** Add `.no-js .site-nav { display:block; position:static }`, `.no-js .menu-toggle, .no-js .lang-switch { display:none }`, and a TC-13 case at 390 px.

3. **MEDIUM: `src/partials/head.html:9-25` and `public/assets/js/main.js:123-138`. The mobile menu has the wrong keyboard focus order and closes only on Escape.**
   - **What is wrong:** In the page code, `<nav id="site-nav">` comes before `.header-tools`, which holds the toggle button. After a keyboard user opens the menu, Tab moves past the header into the page instead of into the menu links. The only way to reach the links is to Shift+Tab back across the three language buttons.
   - **What is also wrong:** The menu closes only on Escape. Tapping outside it does nothing, but AC-07 says "Escape/tap closes it".
   - **Why it matters:** This fails WCAG 2.4.3 (focus order), partly meets AC-07, and TC-07 does not check either part.
   - **Fix:** Put the toggle before `<nav>` in the page code, or put the nav after `.header-tools` and use CSS `order` to keep the desktop layout. Add a document click handler that closes the menu when the click lands outside `nav` and the toggle. Extend TC-07 to cover both.

4. **MEDIUM: Required documentation and licence files are missing (repository root; `style.css:6`).**
   - **What is wrong:** There is no `README.md`, no `AGENTS.md` and no `THIRD_PARTY.md`. NFR-08 requires the first two. `style.css:6` says the fonts are "OFL-1.1, see THIRD_PARTY.md", but that file does not exist.
   - **Why it matters:** NFR-08 is not met. The SIL Open Font License requires the copyright and licence notice to travel with the redistributed font files, and serving them from `public/assets/fonts/` is redistribution.
   - **Fix:** Add `README.md` (purpose, `npm install`, `npm run build`, `npm test`, deployment) and `AGENTS.md` (rules for AI agents: the dictionary is the single source of text, never edit `public/*.html` directly, and so on). Add `THIRD_PARTY.md` and an `OFL.txt` next to the fonts, naming Inter and Cormorant Garamond with their copyright lines.

5. **MEDIUM: `tests/test_site.py`. Several tests cannot fail, or check less than their reported evidence claims.**
   - **What is wrong:**
     - Line 188: `assert … or True` is always true, so the UTF-8 response header is never actually checked.
     - Line 195: as far as I know (not certain), `document.fonts.check()` only reports whether matching font faces are loaded. It does not prove the glyphs exist, and it returns true when no `@font-face` matches at all.
     - Lines 139-140: TC-02 only checks that `h1` is not empty. It never checks that the body text changed, yet `results.md` reports "text … correct".
     - Line 389: TC-15 adds up `content-length` headers. A compressed or chunked response from the deployed site has no such header and counts as 0 bytes, so the weight check passes no matter what.
     - Lines 203-210: TC-06 tests widths up to 1366 px, but NFR-01 says 320–1920 px.
   - **Why it matters:** The "16/16 pass" result overstates what has been verified.
   - **Fix:**
     - Drop `or True`.
     - Assert that the `h1` text equals the dictionary value for that page and language.
     - Measure weight with `response.body()` length or Resource Timing `transferSize`/`encodedBodySize`.
     - Add 1920 px to the widths, or change NFR-01 to match AC-06.
     - Check glyphs, for example by comparing the rendered width with the web font against a fallback font, or say plainly that MT-02 covers this by hand.

6. **MEDIUM: `public/.htaccess:10-16`. HSTS is missing, and the test server does not send the production headers.**
   - **What is wrong:** HTTPS is enforced only by a 301 redirect, and there is no `Strict-Transport-Security` header. The local test server (`test_site.py:44-49`) sends only the CSP and `nosniff`, so the other `.htaccess` headers are never tested.
   - **Why it matters:** A first visit over HTTP can be intercepted (SSL stripping), which weakens NFR-06 and AC-17. Also, I am **not sure** InfinityFree's free plan honours `mod_headers` directives at all. Nothing currently checks it.
   - **Fix:** Once HTTPS is confirmed working, add `Header always set Strict-Transport-Security "max-age=31536000"`. Check the deployed headers with `curl -I https://…`, and add a `BASE_URL`-only test that asserts the CSP, nosniff and HSTS headers are present.

7. **MEDIUM: `public/assets/js/main.js:204-211`. Long messages can exceed mailto limits, and the success message is shown regardless.**
   - **What is wrong:** The body can be up to 1500 characters. A Cyrillic character becomes 6 encoded characters (`%D0%B0`), so the `mailto:` URL can reach about 9,000 characters or more.
   - **Why it matters:** Some mail handlers truncate or silently drop long mailto URLs; the Windows/Outlook limit of about 2,000 characters is the usual example, but I am **not sure** which handlers visitors will actually use. Meanwhile `contact.ok` ("Your email app should open now") is shown unconditionally. So a Kazakh or Russian visitor's message can be cut off without any warning, which undermines FR-06.
   - **Fix:** After building the URL, if `mailto.length > ~1800`, show a translated error asking for a shorter message or to write directly to the address. Alternatively, lower `maxlength` for the body.

8. **LOW–MEDIUM: `.htaccess:15` plus 8 inline `style=""` attributes in `src/pages/`. These are the only reason the CSP allows inline styles.**
   - **Where:** `404.html:8`, `contact.html:10,17,43`, `index.html:34`, `activities.html:12`, `education.html:28`, `plans.html:36`.
   - **What is wrong:** These attributes are the only thing that needs `style-src 'unsafe-inline'`.
   - **Why it matters:** NFR-06 only bans inline scripts, but allowing inline styles leaves room for CSS-injection and data-exfiltration tricks, and it is easy to remove.
   - **Fix:** Replace them with classes such as `.align-start`, `.align-center`, `.narrow { max-width:760px }`, `.mt-2` and `.h2-sm`. Then remove `'unsafe-inline'` from `style-src`.

9. **LOW: `tools/build.py:28-38` and `tests/test_site.py:77-90`. The i18n parser is copied in two places and is fragile.**
   - **What is wrong:** Both copies of the parser assume one `"key": "value",` per line, and that each language block ends at `"\n  }"`. A value split across lines, or a reformatted file, is skipped silently and no error is raised.
   - **Why it matters:** It breaks NFR-08's single-source idea, and it can hide missing translations from TC-04.
   - **Fix:** Move the parser into one shared helper, for example `tools/i18n_dict.py`, used by both scripts. Make it fail on any non-blank line inside a block that it cannot parse. Or store the dictionary as `i18n.json` and generate `i18n.js` from it.

10. **LOW: There is dead or duplicated code.**
    - **What is wrong:**
      - `style.css:112-115`: `.visually-hidden` is never used.
      - `style.css:190`: `.menu-label` copies the same rules by hand.
      - `test_site.py:169`: `allowed = {"edu.now.1"}` has a comment saying the values differ, so the allow-list does nothing.
      - `test_site.py:78`: the docstring ("evaluating i18n.js in the browser later") describes code that does not exist.
    - **Why it matters:** The student has to be able to explain all of the code, and leftover code makes that harder.
    - **Fix:** Put `class="menu-label visually-hidden-sm"` (or similar) on the label instead of copying the rules. Delete the unused allow-list, or leave it empty with an accurate comment. Fix the docstring.

11. **LOW: `style.css:316-330`. Sections the visitor has not scrolled to print as blank space.**
    - **What is wrong:** `.reveal` starts at `opacity:0` and only becomes visible once scrolled into view. The `@media print` block does not reset it.
    - **Why it matters:** A teacher or recruiter who prints a page gets empty areas.
    - **Fix:** Add `.reveal { opacity:1 !important; transform:none !important; }` inside `@media print`.

12. **LOW: `src/partials/foot.html:4` and `style.css:311-313`. The footer links are too small to tap comfortably.**
    - **What is wrong:** The "Privacy" and email links are plain inline text about 24 px tall.
    - **Why it matters:** NFR-01 requires touch targets of at least 36 px, and FR-09 says the privacy link must be reachable on every page.
    - **Fix:** `.site-footer a { display:inline-block; padding:.45rem 0; min-height:36px }`.

13. **LOW: Translation quality in `public/assets/js/i18n.js`.**
    - **Line 272 (RU):** "Исчисление 1 и 2" is a word-for-word copy of "Calculus". The normal Russian course name is "Математический анализ 1 и 2", which also matches the Kazakh at line 91 ("Математикалық талдау").
    - **Line 261 (RU):** "…программирование и дизайн" should use "проектирование", as `plans.sk4` already does at line 337.
    - **Line 367 (RU):** "другие люди обрезаны из кадра" is awkward Russian. Better: "других людей я убрала из кадра".
    - **Line 76 (KK):** "Бағдарламалау негіздері" means "Fundamentals", while the EN and RU versions say "Principles". The three disagree, and **I am unsure** which matches the official course title, so check the transcript.
    - **Why it matters:** This is risk R-03, and visitors will notice unnatural Russian.
    - **Fix:** Have the student confirm the official course names and apply the wording above. Note that TC-04 cannot catch any of these.

14. **LOW: `src/partials/head.html:2` and `main.js:112-113`. Kazakh and Russian visitors briefly see English, and search engines only see English.**
    - **What is wrong:** Every page is served as English (`lang="en"`, English title and description) and switched to KK/RU by JS after loading. That causes a visible flash of English text, and crawlers index only English. A shared `?lang=` link also permanently overwrites the visitor's saved choice (line 96).
    - **Why it matters:** This is minor for FR-02 and NFR-07, but it hurts the KK/RU audience and search visibility.
    - **Fix:** Load `i18n.js`/`main.js` with `defer` and hide content briefly, or accept the trade-off and document it. Optionally generate static `/kk/` and `/ru/` pages in `build.py` with `hreflang` links. Do not store a language that came from the URL unless the visitor actually clicked the switcher.

15. **LOW: `tests/test_site.py:35` and `package.json:6-7`. The test setup is not portable.**
    - **What is wrong:** `CHROME` defaults to `/usr/bin/google-chrome`, so the suite fails on Windows, macOS or any machine without system Chrome. `npm test` does not run the build first, so it can test stale `public/` files; they are current today, but nothing guarantees that. The tests also rewrite the committed `results.md` and `results.json` on every run.
    - **Why it matters:** NFR-08 asks for "one command runs all tests", and the results are only trustworthy if the tested files are current.
    - **Fix:** Use Playwright's bundled Chromium unless `CHROME_PATH` is set. Make the test script `python3 tools/build.py && python3 tests/test_site.py`. Optionally add a test that fails if `build.render()` output differs from `public/*.html`.

**Checked and found fine:**
- The `mailto:` values are properly encoded with `encodeURIComponent`.
- `innerHTML` is used only for `*_html` keys from the site's own dictionary, and the `?lang=` value is checked against the allowed list, so I found no XSS path.
- No secrets are present.
- All three languages have the same keys.
- The font unicode ranges cover every Kazakh letter.
- The colour contrast values I checked pass AA.
- One `h1` per page, labels and alt text are present.
