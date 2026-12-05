# Requirements baseline (T1)

Project: trilingual personal website of Lyazzat Nurperzentova — KBTU, Software Engineering, TSIS #01.
Version: 1.1 · Baseline date: 2026-12-04 · Updated 2026-12-05 after teacher feedback (iteration 3: FR-11…FR-14; iteration 4: FR-15…FR-17)

## 1. Target audience
| Audience | What they need |
|---|---|
| Course teacher and teaching assistants | Check required content, three languages and engineering evidence quickly |
| Future employers / internship recruiters (data analytics) | Understand education, skills and career direction in one or two minutes, often on a phone |
| Classmates, students she curates, family | Read about her in Kazakh or Russian and get in touch |

## 2. User goals
1. Find education, completed subjects and plans without getting lost.
2. Read everything in Kazakh, Russian or English and keep that language while browsing.
3. Contact Lyazzat without her phone number or address being public.

## 3. Scope
**In scope:** 5 public pages (Home, Education, Beyond study, Plans & skills, Contact) + 404 page; KK/RU/EN; contact via email; privacy statement; deployment on InfinityFree free subdomain over HTTPS.

**Exclusions (deliberately out of scope):** login/authentication and private areas; blog/CMS; database; server-side email sending; grades, transcript, date of birth, student ID, phone, home address; analytics and cookies; paid hosting, domain or AI subscriptions.

## 4. Constraints
- Free InfinityFree hosting: static files + PHP only, no SSH; PHP `mail()` is not available on free hosting → contact form cannot send email from the server.
- No purchases (hosting, domain, vibe-coding subscription).
- Deadline: 2026-12-06 23:59:59; individual work.
- Must be explainable by the student at the demonstration → plain HTML/CSS/JS, no framework.

## 5. Risks
| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-01 | Oversharing personal data (grades, ID from transcript) | Medium | High | Content classification table (T2); transcript used only as a source, never published |
| R-02 | Inaccurate or fabricated AI-generated claims | High | High | Every sentence checked against the student's own answers and transcript; no invented projects |
| R-03 | Poor Kazakh translation | Medium | Medium | Student review of KK/RU text; automated completeness test |
| R-04 | Kazakh letters (ә, ғ, қ, ң, ө, ұ, ү, һ, і) not rendered by fonts | Medium | Medium | Self-hosted fonts with Cyrillic-ext subset; TC-05 |
| R-05 | InfinityFree limits (bot protection, SSL activation delay) | Medium | Medium | Manual deployed-site checks in a real browser (MT-01..MT-04) |
| R-06 | Tight deadline | High | High | Two short iterations; automated tests |

## 6. Functional requirements
| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Every page shows the same main menu (Home, Education, Beyond study, Plans & skills, Contact) and marks the current page; on small screens the menu collapses into a toggle button. | Must |
| FR-02 | Every page has a KK/RU/EN language switcher; the chosen language is remembered while browsing and can be shared via `?lang=` in the URL. | Must |
| FR-03 | All content, menu labels, buttons, form labels, validation messages, page titles and meta descriptions exist in Kazakh, Russian and English. | Must |
| FR-04 | Home page shows a short introduction, a photo with alternative text and quick facts (study, school, current activity, goal). | Must |
| FR-05 | Education page shows KBTU, major (Information Systems), previous school (No. 56, Aktobe), completed subjects with short accurate descriptions and current courses. | Must |
| FR-06 | Contact page shows a clickable university email and a form that validates name, email and message and opens the visitor's email app with the message pre-filled. | Must |
| FR-07 | "Beyond study" page shows hobbies, achievements and extracurricular work (mathematics curator). | Must |
| FR-08 | "Plans & skills" page shows the career goal, a roadmap, skills from coursework and this website as a project. | Must |
| FR-09 | A privacy statement is reachable from the footer of every page. | Must |
| FR-10 | Unknown URLs show a styled 404 page with a link back home. | Should |
| FR-11 | Visitors can switch between a light and a dark theme; the system preference is used by default and the choice is remembered. | Must (it. 3) |
| FR-12 | A command palette (Ctrl+K / ⌘K or the Search button) lets visitors search pages and run actions (theme, language, copy email) with the keyboard. | Should (it. 3) |
| FR-13 | The Education page visualises completed courses by area in a chart and lets visitors filter subjects by area. | Must (it. 3) |
| FR-15 | The Home terminal is a live SQL playground: visitors run example or typed read-only queries (SHOW TABLES, SELECT … WHERE/LIKE/ORDER BY/LIMIT, COUNT) on tables about Lyazzat and see results or translated errors. | Must (it. 4) |
| FR-16 | "Beyond study" shows Lyazzat's real bookshelf (13 books), favourite dramas (11 flip cards) and a playlist (18 songs, titles only, no audio) in all three languages. | Must (it. 4) |
| FR-17 | Education shows an animated map route from Aktobe (School No. 56) to Almaty (KBTU); the portrait carries an animated signature; the theme switch uses a circular reveal. | Should (it. 4) |
| FR-14 | The Home page presents key facts interactively: an animated SQL "query about me", animated counters and hobby tiles; the Contact page has a copy-email button and a character counter. | Must (it. 3) |

## 7. Non-functional requirements
| ID | Category | Requirement (measurable) |
|---|---|---|
| NFR-01 | Responsiveness | No horizontal scrolling at widths 320–1920 px; touch targets ≥ 36 px. |
| NFR-02 | Performance | Each page ≤ 600 KB total; no third-party requests; fonts self-hosted. |
| NFR-03 | Accessibility | WCAG 2.1 AA: 0 serious/critical axe-core violations; keyboard usable; skip link; text contrast ≥ 4.5:1; one `h1` per page. |
| NFR-04 | Privacy | No cookies, analytics or trackers; only name and university email published; form data never sent to a server. |
| NFR-05 | Usability & dependability | Content readable without JavaScript (English fallback); works when browser storage is blocked; clear error messages in the selected language. |
| NFR-06 | Security | HTTPS enforced; Content-Security-Policy without inline scripts; no secrets in repository; directory listing disabled. |
| NFR-07 | Internationalisation | `<html lang>` matches the shown language; UTF-8 declared; Kazakh-specific letters render correctly. |
| NFR-08 | Maintainability | All text in one dictionary file (`i18n.js`); header/footer defined once; README + AGENTS.md; one command runs all tests. |

## 8. User stories and acceptance criteria
**US-01** As a teacher, I want to move between all sections easily so that I can check the required content quickly.
- AC-01 Given any page, When I click a menu item, Then that page opens and is marked as current. → TC-01
- AC-07 Given a phone-sized screen, When I tap "Menu", Then the menu opens, and Escape/tap closes it. → TC-07
- AC-08 Given any page, When I follow any internal link or load assets, Then nothing returns an error. → TC-08

**US-02** As a Kazakh- or Russian-speaking visitor, I want to read the site in my language so that I understand everything.
- AC-02 Given any page, When I press ҚАЗ/РУС/ENG, Then text, page title and `<html lang>` change to that language. → TC-02
- AC-03 Given I chose Russian, When I open another page or a shared link with `?lang=kk`, Then the chosen language is kept/opened. → TC-03
- AC-04 Given the dictionary, When it is checked, Then every key exists in all three languages and none is empty. → TC-04
- AC-05 Given Kazakh is selected, When the page renders, Then letters ә ғ қ ң ө ұ ү і display correctly in UTF-8. → TC-05

**US-03** As a recruiter on a phone, I want the site to load fast and fit my screen so that I can read it on the go.
- AC-06 Given widths 320–1366 px, When any page loads in any language, Then there is no horizontal scrolling. → TC-06
- AC-15 Given any page, When it loads, Then it weighs < 600 KB and DOM is ready < 2 s locally. → TC-15

**US-04** As a visitor, I want to send Lyazzat a message so that I can contact her without searching for her email.
- AC-09 Given empty or invalid fields, When I press send, Then I see error messages in the current language and focus moves to the first error. → TC-09
- AC-10 Given valid fields, When I press send, Then my email app opens with subject and message, and no data is sent to a server. → TC-10

**US-05** As a keyboard or screen-reader user, I want an accessible site so that I can use it without a mouse.
- AC-11 Given every page in every language, When axe-core runs, Then there are 0 serious/critical WCAG 2.1 AA violations. → TC-11
- AC-12 Given any page, When I press Tab, Then the skip link is first; images have alt text; form inputs have labels. → TC-12

**US-06** As the site owner, I want my privacy protected so that only information I approved is public.
- AC-14 Given any page, When it loads, Then no third-party requests or cookies occur and there are no CSP errors. → TC-14
- AC-16 Given the published files, When they are scanned, Then they contain no secrets, placeholder text or unused assets. → TC-16

**US-07** As a visitor with JavaScript disabled or a broken link, I want the site to fail gracefully.
- AC-13 Given JavaScript is off, When I open the site, Then English content is visible; Given a wrong URL, Then a styled 404 page appears. → TC-13

**US-08** As the teacher, I want to open the public HTTPS address so that I can verify the launch.
- AC-17 Given the public URL, When I open it with `http://`, Then I am redirected to `https://` with a valid certificate. → MT-01
- AC-18 Given the deployed site, When I switch to Kazakh, Then all letters, images and fonts load. → MT-02
- AC-19 Given a real phone and a second browser (Firefox/Safari), When I browse all pages, Then layout and switching work. → MT-03, MT-04
- AC-20 Given another person uses the site, When they complete 4 tasks, Then problems are recorded and fixed. → MT-05

**US-09** As a visitor who prefers dark screens or uses the site at night, I want a dark theme so that reading is comfortable.
- AC-21 Given any page, When I press the theme button (or my system uses dark mode), Then the dark theme is applied, remembered across pages and all text keeps WCAG AA contrast. → TC-17

**US-10** As a keyboard-oriented IT visitor, I want a command palette so that I can jump anywhere quickly.
- AC-22 Given any page, When I press Ctrl+K and type, Then matching pages/actions are listed, Enter runs one, Esc closes it and focus returns. → TC-18

**US-11** As a recruiter for data roles, I want to see Lyazzat's studies as data so that I quickly understand her profile.
- AC-23 Given the Education page, When it loads, Then a chart shows 22 completed courses by area and filter buttons show only the chosen area with an announced count. → TC-19
- AC-24 Given the Home page, When I scroll to "At a glance", Then the SQL query types itself and shows its result, counters count up, and with reduced motion everything is shown immediately. → TC-20

**US-12** As a curious visitor, I want to explore Lyazzat's data myself so that I get to know her in an interactive way.
- AC-25 Given the Home terminal, When I run a query (chip or typed), Then the correct rows appear, invalid or non-SELECT queries show a translated error, and typed HTML is shown as plain text. → TC-21

**US-13** As a visitor interested in her personality, I want to see her books, dramas and music so that the site feels personal.
- AC-26 Given "Beyond study", When I focus a book, flip a drama card or use the playlist controls with the keyboard, Then title/author, year and current song update, in the selected language. → TC-22
- AC-27 Given Education and Home, When they load, Then the map route draws and the signature writes itself; with reduced motion or without JavaScript the final state is shown. → TC-23

## 9. Prioritised backlog
| # | Item | Links | Priority | Iteration |
|---|---|---|---|---|
| 1 | Requirements, content inventory, privacy classification | T1, T2 | Must | 1 |
| 2 | Sitemap, wireframes, UML, architecture decisions | T3 | Must | 1 |
| 3 | Generate v0.1 with AI from requirements + content | FR-01..FR-09 | Must | 1 |
| 4 | Three-language dictionary + switcher | FR-02, FR-03, NFR-07 | Must | 1 |
| 5 | Contact form with validation | FR-06 | Must | 1 |
| 6 | Automated test suite (16 tests) | NFR-01..NFR-08 | Must | 2 |
| 7 | Fix defects found by tests | DEF-xx | Must | 2 |
| 8 | Agentic code review and corrections | T7 | Must | 2 |
| 9 | 404 page, .htaccess security headers | FR-10, NFR-06 | Should | 2 |
| 10 | Deploy to InfinityFree, deployed-site checks, user test | T8, MT-01..05 | Must | 2 |
| 11 | **Teacher feedback: site must be impressive, not "too simple"** → full visual redesign | NFR-01, NFR-03 | Must | 3 |
| 12 | Dark theme | FR-11 | Must | 3 (was "Could") |
| 13 | Command palette | FR-12 | Should | 3 |
| 14 | Courses chart + subject filter | FR-13 | Must | 3 |
| 15 | SQL terminal, counters, copy email | FR-14 | Must | 3 |
| 16 | Tests TC-17…TC-20 | AC-21…AC-24 | Must | 3 |
| 17 | Creative ideas chosen by Lyazzat (1, 3, 5–8, 10, 11): SQL playground, map, signature, bookshelf, dramas, playlist, circular theme reveal, magnetic buttons | FR-15…FR-17 | Must | 4 |
| 18 | Tests TC-21…TC-23 | AC-25…AC-27 | Must | 4 |
| 19 | Portfolio of data-analysis projects page | — | Could | backlog (future) |
