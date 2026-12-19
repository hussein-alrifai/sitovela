# V0.04 test report — 19 December 2026

Environment: Node.js 24.24.0, npm 11.21.3, Next.js 16.5.3, Linux. Browser tests use a compatible Chromium executable selected through Playwright's PLAYWRIGHT_CHROMIUM_PATH setting. The browser executable is not included in the ZIP.

| Check | Result |
| --- | --- |
| ESLint, generated route types and TypeScript | Pass |
| Unit suite | 17/17 pass |
| Optimized production build | Pass |
| End-to-end browser suite | 17/17 pass |
| All 36 new locale-specific URLs and indexing headers | Pass |
| Invalid service/industry routes | 404 as expected |
| Desktop disclosure menus, keyboard, Escape and outside click | Pass |
| Mobile navigation and nested menu, focus return, locale and price anchors | Pass |
| Industry and service mappings, correct plan price display | Pass |
| Breadcrumbs, cross-links, customer journey, About, footer | Pass |
| Existing homepage, design demo, theme and health regressions | Pass |

A production screenshot review covered the homepage, desktop menus, service and industry detail pages, solutions index, about page, journey and mobile open menu in Italian/English and light/dark at 320, 390, 768 and 1440 widths. No horizontal overflow or page errors were observed in the sampled pages. Photo assets load locally. No full WCAG audit, cross-browser certification or independent security audit has been performed.

No live Vercel deployment or external services were configured. These remain protected development previews, not active commercial services. Robots/noindex are not access control. Known engineering considerations: experimental Next globalNotFound, ESLint 9 lint-tooling version, and future localization, pricing, template and lead-system milestones.

Final clean-package verification: extracted the ZIP into a fresh directory, installed the lockfile with npm ci, and reran the complete quality/build pipeline and all 17 browser tests. All passed. npm audit --omit=dev reported zero known vulnerabilities at the time checked. Final ZIP contains the same tested source plus this verification note.
