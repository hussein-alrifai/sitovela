# V0.02 test report — 19 December 2026

Environment: Node.js 24.24.0, npm 11.21.3, Next.js 16.5.3, Linux. Browser tests used a compatible Chromium executable selected through Playwright's PLAYWRIGHT_CHROMIUM_PATH environment variable. The browser executable is not included in the source ZIP.

| Check | Result |
| --- | --- |
| ESLint | Pass |
| Next.js route type generation and TypeScript | Pass |
| Vitest (foundation and design tokens) | 12/12 pass |
| Optimized production build | Pass |
| Production end-to-end browser tests | 8/8 pass |
| Default system theme, manual choice and persistence across locale and reload | Pass |
| Native dialog keyboard dismissal and focus restoration | Pass |
| Demo form validation, preview and reset | Pass |
| Local WOFF2 font loading and 320px design page layout | Pass |
| Selected text, border and focus contrast checks in both themes | Pass |
| Italian/English routes, prices, health, robots, 404s and mobile nav | Pass |
| Console page errors on sampled production pages | None observed |

Rendered and visually reviewed desktop and mobile layouts, including the home page and the design system in both themes, and the light project overview. No horizontal overflow observed in the sampled layouts. Design tokens and primitives are covered by targeted checks; there has not been a complete WCAG audit, cross-browser certification or independent security review. No live Vercel deployment or external integrations were performed.

The design demo does not transmit or persist form entries. No customer accounts, payments, tenants, publishing or production billing are implemented. The preview's robots and noindex settings are not access control.

Known engineering considerations:
- Next's multi-root fallback still uses the experimental globalNotFound setting; reassess at package upgrades.
- ESLint 9 is used with the selected Next configuration; its npm metadata currently marks the version deprecated. Review lint tooling compatibility in later releases.
- Cinematic marketing redesign is planned for V0.03.

Clean-package verification: the source ZIP was extracted into a fresh directory. `npm ci --no-audit`, `npm run check` and all eight browser tests passed again. `npm audit --omit=dev` reported zero known vulnerabilities at the time checked. The final package contains the same tested source plus this verification note.
