# V0.01 test report — 19 December 2026

Environment: Node.js 24.24.0, npm 11.21.3, Next.js 16.5.3, Linux. Browser tests used a separately installed Chromium executable through Playwright, since the default browser binary was absent and the Playwright CDN was unavailable. The executable is not part of this source package.

| Check | Result |
| --- | --- |
| ESLint | Pass |
| Next.js route type generation and TypeScript | Pass |
| Vitest | 7/7 pass |
| Optimized production build | Pass |
| HTTP root redirects and indexing headers | Pass |
| Browser bilingual navigation and approved pricing | Pass |
| Health, robots, invalid locale and invalid page status | Pass |
| Mobile 390px navigation and horizontal overflow | Pass |
| Browser console page errors on sampled pages | None observed |
| npm audit --omit=dev | Reported zero vulnerabilities at the time checked |

The desktop home page and project overview and 390px mobile versions were rendered in Chromium and visually reviewed. Small plural wording and price label formatting were corrected, followed by a fresh full build and end-to-end rerun (4/4 pass).

The test suite does not constitute a security audit or legal/commercial approval. V0.01 does not have payment, authentication, user data or tenant functionality to audit. Vercel deployment and external integrations have not been performed. The private preview uses noindex and robots exclusions, neither of which restricts visitors.

Known engineering considerations:
- Next's multi-root fallback uses its experimental globalNotFound setting; reassess at package upgrades.
- ESLint 9 is used with the selected Next configuration; its npm metadata currently marks the version deprecated. Review lint tooling compatibility in later releases.
- Design-system fonts and polished public homepage are reserved for V0.02 and V0.03 respectively.

Clean-package verification: extracted the ZIP into a fresh directory, ran npm ci and npm run check; install, lint, type checking, 7 unit tests and optimized build passed.
