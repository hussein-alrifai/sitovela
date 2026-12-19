# V0.03 test report — 19 December 2026

Environment: Node.js 24.24.0, npm 11.21.3, Next.js 16.5.3, Linux. Browser tests use a compatible Chromium executable selected through Playwright's PLAYWRIGHT_CHROMIUM_PATH setting. The browser executable is not included in the source ZIP.

## Checks
- ESLint, generated route types and TypeScript: pass.
- Unit tests: 14/14 pass (catalog and localization, design tokens, concept/translation coverage).
- Optimized production build: pass.
- Browser tests: 12/12 pass (existing foundation and design system plus homepage).
- Homepage: navigation anchors, original planned prices, project link, actual local WebP asset request; concept selection, title and palette editing, desktop/mobile preview, reset and reload.
- Language: Italian and English navigation and equivalent demo labels.
- FAQ: native keyboard-openable disclosures.
- Appearance: system/manual light/dark, preference persistence, reduced motion.
- Responsive layout: 320, 390, 768 and 1440 widths; no horizontal overflow in tested views.
- Production screenshot review: Italian and English homepage, dark and light, desktop, tablet and phone. No page errors observed on sampled pages. The decorative phone-body headline size was reduced after visual inspection to avoid an awkward word break; tests re-run.

No independent WCAG audit, cross-browser certification or independent security audit has been performed. No live Vercel deployment or external services have been configured. No customers, transactions, publishing or persistent editor content are involved. The portfolio placeholders explicitly indicate fictional concept examples and future verified testimonials.

Known engineering considerations: experimental Next globalNotFound, deprecated ESLint 9 lint-tooling version, and separate future localization, pricing, template and lead-system milestones. Robots/noindex are not access control.

Final clean-package verification: extracted the ZIP into a fresh directory and repeated npm ci, the complete quality/build pipeline (14 unit tests), and the 12 browser tests. All passed. After the narrow-screen control adjustment, reviewed the final 320px controls and desktop phone mockup again. npm audit --omit=dev reported zero known vulnerabilities at the time checked. The final ZIP contains the same tested source plus this verification note.
