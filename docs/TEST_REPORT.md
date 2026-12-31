# V1.02 — Local verification
- Production Next.js build and TypeScript checks passed.
- Lint, 138 unit tests (20 suites), and 4 smoke tests passed before final minor UI copy refinement; final build rechecked TypeScript.
- New PostgreSQL-compatible PGlite integration test passed: existing alias preservation, automatic backfill, duplicate names, authentication and MFA enforcement, protected history, old and new address resolution, unpublish privacy, reclaim, migration reapply and read-only verifier.
- 3 built-server HTTP tests passed with simulated Supabase, including the commercial address flow (automatic assignment, publishing, preserved route, old UUID redirect, rename, old alias redirect, unpublish), cross-origin/anonymous protection and webhook rejection.
- The interactive browser test was attempted, but Chromium's executable is missing in the local environment, so it could not launch. The assertion for the editor publication link is included in CI; verify it in the customer's real browser after deploying.
- Hosted Vercel and production Supabase have not been modified or tested. Real payments remain disabled.
