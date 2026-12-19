# V0.05 test report — 19 December 2026

Environment: Node.js 24.24.0, npm 11.21.3, Next.js 16.5.3, Linux. Browser tests use a compatible Chromium executable selected through Playwright's PLAYWRIGHT_CHROMIUM_PATH setting. The browser executable is not included in the ZIP.

| Check | Result |
| --- | --- |
| ESLint, generated route types and TypeScript | Pass |
| Unit suite | 24/24 pass |
| Optimized production build | Pass |
| End-to-end browser suite | 23/23 pass |
| All 42 localized content URLs | HTTP 200, canonical, it/en/x-default, localized title/description and noindex |
| Translation dictionaries | 506 strings per language; key parity, valid ICU, matching argument contracts |
| Locale selection and redirect policy | Italian default, remembered explicit preference, query-preserving temporary redirect, private caching |
| Language switching | Same route, repeated query keys, fragments; no-JS path fallback |
| Missing routes | Actual 404 in Italian/English and neutral unsupported-locale fallback |
| Product formatting | EUR integer cents; quantity plurals, release date, media storage and Rome timestamps |
| Prior functionality | Homepage demo, themes, design showcase, service/solution navigation, project overview, health |

Production screenshots of the localized 404 pages were reviewed. Automated coverage includes the previously tested responsive public and demo experience. No full WCAG audit, cross-browser certification or independent security audit has been performed.

No live deployment or external services were configured. These remain protected development previews, not active commercial services. Robots/noindex are not access control. Known engineering considerations: experimental Next globalNotFound, ESLint 9 lint-tooling version, and future pricing, templates, lead handling, customer/transaction localization and legal review.

Final clean-package verification: extracted the ZIP into a fresh directory, installed its locked dependencies with npm ci, and reran lint, typecheck, all 24 unit tests, the optimized production build and all 23 browser tests. All passed. A separate production build with a reserved test origin confirmed absolute canonicals and alternates; that origin is not configured in the project. Mobile 390px dark-mode review of both project pages and three error pages showed no horizontal overflow or page errors. npm audit --omit=dev reported zero known vulnerabilities at the time checked. The final ZIP contains the tested source plus this verification note.
