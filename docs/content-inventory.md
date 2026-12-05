# Content inventory, privacy classification and ethics (T2)

## 1. Content inventory (all three languages)
| Section / page | Content item | KK | RU | EN | Source | Owner |
|---|---|---|---|---|---|---|
| Home | Name, introduction, quick facts | ✔ | ✔ | ✔ | Student's own answers (AI exchange 4) | Lyazzat |
| Home | Portrait photo `lyazzat.jpg` | alt ✔ | alt ✔ | alt ✔ | Student's own photo (sent by her, replaced on 4 Dec at her request with a wider shot at a concert); cropped to her; the crowd in the background is distant and not identifiable; any metadata stripped on export | Lyazzat |
| Education | KBTU, programme, school, faculty, year | ✔ | ✔ | ✔ | Student's answers + official KBTU transcript (used as source only, **not published**) | Lyazzat / KBTU |
| Education | 15 completed subjects with descriptions, 6 current subjects | ✔ | ✔ | ✔ | Course names from transcript; descriptions written for the site and checked against course topics | Lyazzat |
| Beyond study | Mathematics curator, olympiads, essays, history defences, hobbies | ✔ | ✔ | ✔ | Student's answers | Lyazzat |
| Plans & skills | Data-analyst goal, roadmap, skills | ✔ | ✔ | ✔ | Student's answers; skills limited to completed courses | Lyazzat |
| Contact | University email, form labels, 4 validation messages, privacy statement | ✔ | ✔ | ✔ | Student's answers | Lyazzat |
| Beyond study / SQL | 13 books (title, author), 11 Korean dramas (title, year), 18 songs (title, artist) | ✔ | ✔ | ✔ | Lists sent by Lyazzat (AI exchange 9); drama years checked online; English version uses official English titles; Russian and Kazakh versions use the Russian edition titles Lyazzat read/watched, because most works have no official Kazakh translation and literal translations sounded unnatural (her decision); the Kazakh novel keeps its original title; explicit-tagged and Russian/Kazakh-language songs left out at her request | Lyazzat (lists); titles belong to their authors — no covers, lyrics or audio used |
| Education | Map of Kazakhstan, route Aktobe → Almaty | ✔ | ✔ | ✔ | Natural Earth outline (public domain); straight-line distance computed (≈ 1 690 km) | Public domain |
| Home | Signature "Lyazzat" | — | — | — | Great Vibes font (OFL-1.1) converted to an SVG path | Lyazzat / OFL font |
| All pages | Menu, buttons, footer, page titles, meta descriptions, 404 text | ✔ | ✔ | ✔ | Written for the site | Lyazzat |
| All pages | Fonts Inter, Cormorant Garamond | — | — | — | Fontsource (OFL-1.1) | Third party, see THIRD_PARTY.md |
| All pages | Favicon "L" | — | — | — | Created for the project (SVG) | Lyazzat |

No certificates, icons, logos (including the KBTU logo) or third-party images are used.

## 2. Classification of personal details
| Detail | Classification | Decision |
|---|---|---|
| Full name | Public | Published |
| University (KBTU), programme, year of study | Public | Published |
| Previous school (No. 56, Aktobe) | Public | Published (city only, no address) |
| Hobbies, achievements, curator work | Public | Published (no names of students or employer) |
| Completed / current course names | Public | Published (names only) |
| University email `l_nurperzentova@kbtu.kz` | Public | Published as the only contact |
| Portrait photo | Public (with consent) | Published, cropped |
| Grades, GPA, failed/retaken courses | Private | **Omitted** |
| Student ID (24B031936) | Private | **Omitted** |
| Date of birth, patronymic | Private | **Omitted** |
| Phone number, home address, personal social media | Private | **Omitted** |
| Transcript / documents | Private | **Omitted** (not uploaded to hosting or repository) |
| Other people in the photo | Private (third parties) | **Omitted** — photo cropped tightly; only a distant, unidentifiable crowd remains in the background, so no individual is shown |
| Names of curated students | Private (third parties, minors) | **Omitted** |

## 3. Privacy and ethical risk assessment
| Risk | What could go wrong | Control |
|---|---|---|
| Oversharing | The transcript contains grades, student ID and date of birth; AI could copy them into the site. | Classification above; transcript kept out of `public/` and git; TC-16 scans published files. |
| Copyright | Copying photos, icons, templates or text from other sites. | Only own photo and own text; fonts under OFL-1.1 with attribution; design inspired by, not copied from, the reference sites. |
| False claims | AI "improves" the profile with invented projects, internships or skills (e.g. "Python expert", "open to internships"). | Every statement traced to the student's answers or transcript; no projects claimed except this website; skills limited to completed courses. |
| Bias in generated text | Generated text can be generic, overly self-promotional or stereotyped. | Neutral, factual wording; student reviews KK/RU/EN text. |
| Account security | Hosting (InfinityFree), GitHub and email accounts could be taken over. | Unique strong passwords, 2FA on GitHub and email, no passwords in repository or submission files. |
| Third parties in photos | People in the background could be identifiable. | Photo cropped to the student; only a distant crowd remains, no recognisable faces (checked at full size). |

## 4. Contact method
Only the university email is published. The contact form does not store or send data; it opens the visitor's
own email app, so no personal data of visitors is collected by the site.
