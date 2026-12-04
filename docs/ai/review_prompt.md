You are a senior code reviewer. Review the static personal website repository at /home/claude/work/repo
(read-only — do NOT modify any files).

Context:
- Requirements baseline: docs/requirements.md (FR-01..FR-10, NFR-01..NFR-08, AC-01..AC-20).
- Deployed files: public/ (HTML pages built by tools/build.py from src/partials + src/pages; assets/js/i18n.js = KK/RU/EN dictionary; assets/js/main.js = language switching, menu, form; assets/css/style.css; .htaccess for InfinityFree Apache hosting).
- Tests: tests/test_site.py (Playwright + axe-core), all 16 currently pass.
- Constraints: free InfinityFree hosting (no PHP mail), no frameworks, no third-party requests, the student must be able to explain the code.

Review the code against: (1) the requirements, (2) security (XSS, CSP, headers, secrets, mailto handling),
(3) accessibility (WCAG 2.1 AA, keyboard, screen readers, language markup), (4) maintainability and code quality
(duplication, dead code, test reliability), (5) translation quality issues you can detect.

Output a numbered list of findings. For each: severity (high/medium/low), file and line, what is wrong,
why it matters, and a concrete suggested fix. Report only real issues you verified by reading the code;
say explicitly if you are unsure. Max ~15 findings, most important first.
