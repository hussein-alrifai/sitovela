# V0.10 verification — 20 December 2026

- `npm run check`: ESLint, TypeScript, unit tests and production build.
- `npm run test:database`: actual PostgreSQL schema, roles, RLS, RPCs, missing/unconfirmed identities, cross-tenant authorization, direct table write rejection, idempotency, validity, draft cap, deletion restrictions, migration rerun, independent lead grants and read-only verification.
- `npm run test:e2e`: earlier public/account-preview browser regressions and disabled workspace API check.
- `npm run test:auth-live`: fictional local provider, real Supabase client SDK/cookies, embedded PostgreSQL-backed tenant endpoints, two separately signed-in customers and denied foreign writes.
- Route catalog: 74 public localized URLs, plus two private localized accounts. Preview disabled by default; no live provider calls.

See accompanying release message for final clean archive results. Hosted Supabase, hosted PostgREST, SMTP, production abuse/load and multi-connection concurrency testing, cross-browser certification and an independent security audit are pending. The database test uses a minimal local Auth schema and roles, not a deployed Supabase service. No real account data is collected in tests.
