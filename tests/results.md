# Test results

Target: `http://127.0.0.1:34311` · Browser: Chrome 158.0.8127.88

| ID | Test | Requirement | Result | Evidence |
|---|---|---|---|---|
| TC-01 | Navigation: every menu link opens and marks the current page | FR-01, AC-01 | PASS | 5 pages × 5 menu links reachable; aria-current correct; click-through works |
| TC-02 | Language switch: KK/RU/EN buttons change text, <html lang>, title | FR-02, NFR-07, AC-02 | PASS | 15 page/language combinations: text, lang attribute, title and pressed state correct |
| TC-03 | Language persists across pages and via ?lang= in shared links | FR-02, AC-03 | PASS | RU kept after navigating Home→Contact; ?lang=kk link opens in Kazakh in a fresh browser |
| TC-04 | Translation completeness: same keys, no empty or untranslated values | FR-03, NFR-07, AC-04 | PASS | 171 keys present in kk/ru/en; none empty; all 153 keys used by pages exist |
| TC-05 | Kazakh & Cyrillic characters render; UTF-8 declared | NFR-07, AC-05 | PASS | meta charset UTF-8 on all pages; Kazakh letters rendered: іғқңүұәө; no mojibake |
| TC-06 | Responsive layout: no horizontal scrolling at 320–1366 px | NFR-01, AC-06 | PASS | 75 combinations (5 widths × 5 pages × 3 languages) without overflow |
| TC-07 | Mobile menu: opens/closes, aria-expanded, Escape closes | FR-01, NFR-03, AC-07 | PASS | toggle works at 390 px; aria-expanded updates; Escape closes; menu link navigates |
| TC-08 | Links & assets: no broken internal links, images, fonts, scripts | FR-08, NFR-05, AC-08 | PASS | 53 link checks and all page assets returned 200; mailto links correct |
| TC-09 | Contact form: validation messages in the selected language | FR-06, NFR-05, AC-09 | PASS | empty/invalid input blocked; KK messages shown; focus moved; messages re-translated to RU on switch |
| TC-10 | Contact form: valid input opens a mailto with encoded data, nothing sent to a server | FR-06, NFR-04, AC-10 | PASS | valid input clears errors, shows status, builds an encoded mailto: link; no POST/PUT request leaves the browser |
| TC-11 | Accessibility: axe-core finds no serious/critical WCAG 2.1 AA issues | NFR-03, AC-11 | PASS | 18 page/language runs; serious/critical: 0; no violations |
| TC-12 | Accessibility: one h1, alt text, labels, skip link, keyboard focus | NFR-03, AC-12 | PASS | single h1 per page, all images have alt, all inputs labelled, skip link is first Tab stop |
| TC-13 | Graceful failure: site readable with JavaScript disabled; 404 page | NFR-05, AC-13 | PASS | English fallback visible without JS; nested 404 URL shows styled 404 page; works with storage blocked |
| TC-14 | Privacy & security: no third-party requests, no console errors under CSP | NFR-04, NFR-06, AC-14 | PASS | only first-party requests; 0 cookies; 0 console errors with the production CSP |
| TC-15 | Performance: page weight and load time | NFR-02, AC-15 | PASS | heaviest page ≈ 274 KB (< 600 KB); DOMContentLoaded < 2 s locally |
| TC-16 | Repository hygiene: no secrets, placeholders or unused files in public/ | NFR-06, NFR-08, AC-16 | PASS | no secrets/placeholder text found; every asset in public/ is referenced |
