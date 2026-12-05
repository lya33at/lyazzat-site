# Test results

Target: `http://127.0.0.1:58067` · Browser: Chrome 158.0.8127.88

| ID | Test | Requirement | Result | Evidence |
|---|---|---|---|---|
| TC-01 | Navigation: every menu link opens and marks the current page | FR-01, AC-01 | PASS | 5 pages × 5 menu links reachable; aria-current correct; click-through works |
| TC-02 | Language switch: KK/RU/EN buttons change text, <html lang>, title | FR-02, NFR-07, AC-02 | PASS | 15 page/language combinations: h1 and body text equal the dictionary; lang attribute, title and pressed state correct |
| TC-03 | Language persists across pages and via ?lang= in shared links | FR-02, AC-03 | PASS | RU kept after navigating Home→Contact; ?lang=kk link opens in Kazakh in a fresh browser |
| TC-04 | Translation completeness: same keys, no empty or untranslated values | FR-03, NFR-07, AC-04 | PASS | 254 keys present in kk/ru/en; none empty; all 209 keys used by pages exist |
| TC-05 | Kazakh & Cyrillic characters render; UTF-8 declared | NFR-07, AC-05 | PASS | meta charset UTF-8 on all pages; Kazakh letters rendered: іғқңүұәө; no mojibake; Cyrillic-ext subsets of both fonts loaded |
| TC-06 | Responsive layout: no horizontal scrolling at 320–1920 px | NFR-01, AC-06 | PASS | 90 combinations (6 widths 320–1920 px × 5 pages × 3 languages) without overflow |
| TC-07 | Mobile menu: opens/closes, aria-expanded, Escape closes | FR-01, NFR-03, AC-07 | PASS | toggle works at 390 px; aria-expanded updates; Tab enters the menu; Escape and tap outside close it; menu link navigates |
| TC-08 | Links & assets: no broken internal links, images, fonts, scripts | FR-08, NFR-05, AC-08 | PASS | 59 link checks and all page assets returned 200; mailto links correct |
| TC-09 | Contact form: validation messages in the selected language | FR-06, NFR-05, AC-09 | PASS | empty/invalid input blocked; KK messages shown; focus moved; messages re-translated to RU on switch |
| TC-10 | Contact form: valid input opens a mailto with encoded data, nothing sent to a server | FR-06, NFR-04, AC-10 | PASS | valid input clears errors, shows status, builds an encoded mailto: link; over-long Cyrillic message blocked with an error; no POST/PUT request leaves the browser |
| TC-11 | Accessibility: axe-core finds no serious/critical WCAG 2.1 AA issues | NFR-03, AC-11 | PASS | 18 page/language runs; serious/critical: 0; no violations |
| TC-12 | Accessibility: one h1, alt text, labels, skip link, keyboard focus | NFR-03, AC-12 | PASS | single h1 per page, all images have alt, all inputs labelled, skip link is first Tab stop |
| TC-13 | Graceful failure: site readable with JavaScript disabled; 404 page | NFR-05, AC-13 | PASS | English fallback and mobile menu work without JS, form hidden (no data to server); nested 404 URL shows styled 404 page; works with storage blocked |
| TC-14 | Privacy & security: no third-party requests, no console errors under CSP | NFR-04, NFR-06, AC-14 | PASS | only first-party requests; 0 cookies; 0 console errors under a strict CSP without unsafe-inline; security headers present |
| TC-15 | Performance: page weight and load time | NFR-02, AC-15 | PASS | heaviest page ≈ 448 KB (< 600 KB); DOMContentLoaded < 2 s locally |
| TC-16 | Repository hygiene: no secrets, placeholders or unused files in public/ | NFR-06, NFR-08, AC-16 | PASS | no secrets/placeholder text; every asset referenced; public/ matches build output; no inline styles or scripts |
| TC-17 | Dark theme: toggle, saved choice, system preference, contrast in both themes | FR-11, NFR-03, AC-21 | PASS | toggle switches theme, aria-pressed and theme-color; choice kept across pages; system dark mode respected; axe: 0 serious/critical issues on 5 pages in dark theme |
| TC-18 | Command palette: Ctrl+K, search, keyboard, focus management | FR-12, NFR-03, AC-22 | PASS | opens with Ctrl+K as modal dialog; 11 commands; search filters (RU, KK); Tab trapped; Esc returns focus; language and page commands work |
| TC-19 | Education: donut chart matches data, subject filter with live status | FR-13, NFR-03, AC-23 | PASS | legend sums to 22 and 5 donut segments fill the full circle; filter counts 14/5/4/3/2; filtering, aria-pressed and translated live status work |
| TC-20 | Home widgets: SQL terminal, counters, copy email, reduced motion | FR-14, NFR-05, AC-24 | PASS | query types and result appears; counter reaches 22; reduced motion shows final state and stops animations; copy button: 'Email copied to clipboard' (clipboard = l_nurperzentova@kbtu.kz) |
| TC-21 | SQL playground: queries, filters, sorting, errors, safe output | FR-15, NFR-06, AC-25 | PASS | SHOW TABLES, SELECT with WHERE/LIKE/ORDER BY/LIMIT/COUNT correct; unknown table/column and DROP rejected; typed HTML rendered as text; history and RU re-translation work |
| TC-22 | Bookshelf, drama cards and playlist: data, keyboard, languages | FR-16, NFR-03, AC-26 | PASS | 13 books, 11 dramas, all titles in kk/ru/en; spine focus shows title+author and re-translates; card flips with Enter; next/prev wrap, pause, track select work |
| TC-23 | Map, signature, theme reveal: render, motion and fallbacks | FR-17, NFR-05, AC-27 | PASS | Kazakhstan map with accessible title, route draws on scroll, KK labels; signature completes; theme switch with circular reveal cleans up; reduced motion shows final states; lists readable without JS |
