# V0.22 verification — 20 December 2026

## Release checks
- Clean ZIP extraction and npm ci on Node 24: passed.
- npm run check (ESLint, generated route types, TypeScript, unit tests and production build): passed, 79/79 unit tests.
- npm run test:database: passed, 53/53 embedded PostgreSQL security and integration checks (13 tenant, 14 access, 12 admin, 14 builder).
- Combined V0.11 → V0.22 migration: applied to a V0.11 test database, read-only verified, reapplied successfully.
- npm run test:e2e: passed, 49/49 public and default-disabled-feature browser tests.
- npm run test:auth-live: passed, 10/10 tests in the clean extracted project, after correcting ambiguous browser test selectors, adding explicit select labels and improving short published-page viewport styling.
- Desktop and mobile admin, customer editor and published website screenshots inspected.

Tests exercise actual embedded PostgreSQL with fictional Auth claims and local mock Auth/REST/Storage, actual Sharp image decoding, browser rendering and same-origin application routes. No hosted Supabase/Vercel or real users were accessed. Hosted integration, genuine authenticator/recovery, abuse and concurrency/load testing, legal/privacy review, independent security/accessibility audits and backup/restore remain required. These results establish a local development milestone, not production readiness.
