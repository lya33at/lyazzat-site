# AGENTS.md — instructions for AI coding agents

## Scope
Static trilingual (kk/ru/en) personal website of Lyazzat Nurperzentova for KBTU Software Engineering TSIS #01.
Only change what the task asks. Requirements live in `docs/requirements.md` (FR-xx, NFR-xx, AC-xx).

## Hard rules
- **Truthfulness:** never invent achievements, projects, skills, dates or links. Content must come from the owner.
- **Privacy:** never publish grades, GPA, student ID, date of birth, phone, address or documents (see `docs/content-inventory.md`).
- **No third parties:** no CDNs, analytics, trackers, cookies or external fonts. Everything is self-hosted.
- **No inline scripts or `on*=` handlers** — the CSP in `public/.htaccess` blocks them.
- **No secrets** in the repository. The site has no login and needs no keys.
- No frameworks or build tools beyond `tools/build.py`; the owner must be able to explain every line.

## Conventions
- Personal lists (books, dramas, songs) live only in `public/assets/js/data.js`; keep its body valid JSON and every title in kk/ru/en (songs keep original titles). Never add covers, lyrics or audio.
- In `features.js` all feature variables share one function scope — prefix them (`sqlInput`, not `input`) to avoid `var` collisions (see DEF-19).
- All visible text goes in `public/assets/js/i18n.js` under the same key in `kk`, `ru` and `en`.
  Keys are `section.item` (e.g. `edu.s.db.d`); keys ending in `_html` may contain inline markup.
- Pages are edited in `src/pages/*.html`; shared header/footer in `src/partials/`. Never edit `public/*.html` by hand.
- Internal links carry `data-internal` so `main.js` can add `?lang=`.
- CSS: use the design tokens in `:root` (light) and `:root[data-theme="dark"]`; mobile breakpoints at 880 px and 480 px; respect `prefers-reduced-motion`.
- JS: core behaviour in `main.js`; visual/interactive features in `features.js` as isolated blocks that check their elements exist. Use `window.Site.t(key)` for text and the `site:lang` event to re-render after a language switch. Set styles only through CSSOM (`el.style.setProperty`), never `style=""` attributes.
- Every new feature must work with the keyboard, without JavaScript (content still readable) and with reduced motion.
- Commit messages: `type: summary` (feat, fix, docs, test, refactor), reference DEF-xx / FR-xx when relevant.

## Commands
```bash
python3 tools/build.py          # build public/*.html
python3 tests/test_site.py      # must print 23/23 passed before committing
```

## Acceptance criteria
A change is done when: the build succeeds, all tests pass, the three languages are complete (TC-04),
no horizontal scrolling at 320 px (TC-06), axe-core reports 0 serious/critical issues (TC-11),
and README/docs are updated if behaviour changed.
