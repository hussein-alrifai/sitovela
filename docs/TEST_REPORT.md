# V0.09 verification — 20 December 2026

| Check | Coverage |
|---|---|
| ESLint, TypeScript, unit tests (52), production build | `npm run check` |
| Browser regressions (45) | `npm run test:e2e`: all prior public flows plus bilingual account preview, private redirects, no-store, rejected demo submissions and mobile layouts |
| Isolated Auth integration (2) | `npm run test:auth-live`: real SDK requests and cookies against a fictional local-only provider; registration, confirmation, invalid code, profile, locale switch, logout, recovery, old/new password and origin checks; forged session rejected |
| Route catalog | 74 public localized URLs, plus two protected localized account routes |
| Database | No new SQL; V0.08 lead schema unchanged |

See the accompanying release message for the clean archive test results. No real hosted Auth credentials or email delivery were configured/tested. Live Supabase settings, rate limits, privacy notice, SMTP, and a production security/abuse review must be verified before collecting real accounts. Demo mode is default. No independent audit, cross-browser certification or full WCAG certification. The isolated mock is strictly a test fixture.
