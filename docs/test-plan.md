# Test plan (T6)

## Automated tests — `python3 tests/test_site.py`
23 tests (TC-01…TC-23) run in headless Chrome via Playwright, with axe-core for accessibility.
The local test server sends the same Content-Security-Policy as `public/.htaccess`.
Results: `tests/results.md` / `tests/results.json`. The same suite runs against the live site with
`BASE_URL=https://<subdomain> python3 tests/test_site.py`.

## Manual tests on the deployed site (after upload to InfinityFree)
| ID | Check | Steps | Expected | AC |
|---|---|---|---|---|
| MT-01 | HTTPS | Open `http://<subdomain>/` | Redirect to `https://`, padlock shown, no certificate warning | AC-17 |
| MT-02 | Live languages & assets | On every page press ҚАЗ, РУС, ENG | All text changes; Kazakh letters ә ғ қ ң ө ұ ү і correct; photo and fonts load; no 404 in DevTools → Network | AC-18 |
| MT-03 | Real phone | Open the URL on a phone (Safari or Chrome); open the menu; switch language; fill the form | Fits screen, menu works, email app opens with message | AC-19 |
| MT-04 | Second browser | Open all pages in Firefox (or Edge/Safari) on a computer | Same layout and behaviour as Chrome | AC-19 |
| MT-05 | User test with another person | Give a classmate/friend 4 tasks without help: (1) find the school Lyazzat finished, (2) switch the site to Kazakh and open "Plans", (3) find which subjects she is studying now, (4) send a test message | Tasks completed; problems and comments recorded and fixed | AC-20 |

## Defect log
| ID | Found by | Description | Severity | Fix | Status |
|---|---|---|---|---|---|
| DEF-01 | TC-06 | Header overflowed by ~30 px at 320 px width (brand + language switch + "Menu" button) on all pages | Medium | Menu button becomes a 44 px icon button below 480 px (label kept for screen readers); smaller gutters and gaps | Fixed (commit 2) |
| DEF-02 | Build | `build.py` stopped: page `index` looked for `meta.index.title`, dictionary had `meta.home.*` | Low | Renamed keys to `meta.index.*` | Fixed (before v0.1 commit) |
| DEF-03 | TC-14 | `.htaccess` was not created because the shell command chain stopped after DEF-02 | Medium | File recreated; test now reads CSP from it | Fixed (commit 2) |
| DEF-04 | TC-11 (test defect) | axe-core could not be injected — the site's CSP correctly blocks inline scripts | Low | Test context uses `bypass_csp` only for axe injection | Fixed |
| DEF-05 | TC-11 (test defect) | 10 false "color-contrast" results: text measured while fading in (opacity < 1) | Low | Accessibility test runs with `prefers-reduced-motion: reduce` | Fixed |
| DEF-06 | TC-10 | Generated `mailto:` link could not be verified automatically | Low | Form stores the generated link in `data-mailto` | Fixed |
| DEF-07 | TC-12 (test defect) | Skip-link check was timing-dependent (URL read before the hash changed) | Low | Waits for `location.hash === '#main'` | Fixed |
| DEF-08 | Agentic review #1 | Without JavaScript the form did a GET to `contact.html?name=…&email=…`, sending visitor data to the server (contradicted privacy statement) | High | Form hidden without JS, note with the email address shown instead; TC-13 checks it | Fixed (commit 3) |
| DEF-09 | Agentic review #2 | Without JavaScript the menu was unreachable on phones | High | `.no-js` CSS shows the menu inline; TC-13 at 390 px | Fixed (commit 3) |
| DEF-10 | Agentic review #3 | Mobile menu: Tab skipped the opened menu; tapping outside did not close it | Medium | Toggle placed before `<nav>` in the DOM; outside-click handler; TC-07 extended | Fixed (commit 3) |
| DEF-11 | Agentic review #7 | Long Cyrillic messages produced `mailto:` links > 2000 characters that some email apps cut | Medium | `maxlength` 1000 + length check with a translated error | Fixed (commit 3) |
| DEF-12 | Agentic review #13 | Unnatural Russian ("Исчисление", "дизайн", photo sentence); KK "негіздері" ≠ "Principles" | Low | Wording corrected in `i18n.js` | Fixed (commit 3) |
| DEF-13 | Owner review (AI exchange 6) | Portrait looked too zoomed in: the `height` attribute of `<img>` overrode the CSS `aspect-ratio`, so `object-fit: cover` cut off the sides. Owner also supplied a better photo | Medium | `height: auto` on the portrait; new photo cropped wider (owner's choice) | Fixed (commit 5) |
| DEF-14 | TC-06 (iteration 3) | The rotated marquee band made the home page 4–20 px wider than the screen at every width | Medium | `overflow-x: clip` on the hero section | Fixed (commit 6) |
| DEF-15 | TC-06 (iteration 3) | Long Russian heading "О конфиденциальности" overflowed at 320 px | Low | Headings wrap/hyphenate (`overflow-wrap`, `hyphens: auto`) | Fixed (commit 6) |
| DEF-16 | Visual check (iteration 3) | Empty toast pill was visible at the bottom edge of the screen | Low | Toast hidden with `visibility` until shown | Fixed (commit 6) |
| DEF-17 | TC-16 (test defect) | Hygiene check flagged the legitimate HTML `placeholder` attribute as placeholder text | Low | Check limited to visible text in HTML | Fixed |
| DEF-18 | TC-20 (test defect) | `wait_for_function` with an expression string is blocked by the site's CSP (`unsafe-eval`) | Low | Tests use function syntax `() => …` | Fixed |
| DEF-19 | TC-18 (iteration 4) | Command palette stopped working: the new SQL code declared `var input` / `render` in the same function scope, overwriting the palette's variables (JavaScript `var` hoisting) | High | SQL variables renamed (`sqlInput`, `sqlRender`, …) | Fixed (commit 9) |
| DEF-20 | TC-11 / TC-17 (iteration 4) | White titles on 4 book-spine colours had contrast 2.7–4.4 : 1 | Medium | Darker spine colours (≥ 4.5 : 1) | Fixed (commit 9) |
| DEF-21 | Visual check (iteration 4) | "Almaty / KBTU" label overlapped the route line on the map | Low | Label moved to the right of the pin | Fixed (commit 9) |
| DEF-22 | Visual check (iteration 4) | Taller interactive terminal stretched the counter cards | Low | Terminal spans the full bento width; counters in a row below | Fixed (commit 9) |
| DEF-23 | TC-23 (test defect) | Fixed waits were shorter than the signature (3.9 s) and theme-reveal animations | Low | Tests wait for the final state with `wait_for_function` | Fixed |
| DEF-24 | MT-02 (deployed site) | InfinityFree sets its own anti-bot cookie `__test`, so the privacy statement "this site uses no cookies" was not accurate on the live site | Medium | Privacy statement corrected in kk/ru/en (the site sets no cookies; the free host adds one technical cookie); TC-14 allows only this cookie on the deployed site | Fixed (commit 12) |
