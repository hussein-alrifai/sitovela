# V0.33 verification — 21 December 2026

- Full archive extracted at repository root; all preceding V0.22 file paths retained. Clean npm ci on Node 24.24.0 succeeded.
- Clean npm run check (ESLint, generated route types, TypeScript, unit tests and Next.js 16.5.3 production build) succeeded; 85/85 unit tests across 13 files.
- Embedded PostgreSQL suite: 66/66 checks passed (13 tenant, 14 access, 12 admin, 14 builder, 13 new operations), including additive upgrade/reapply, verifier and cross-tenant restrictions, MFA, stock bounds, booking uniqueness, public opt-ins, trial billing events and fiscal snapshots.
- Public/default-disabled browser regression: 50/50 passed after adding legal metadata and updating release expectations.
- Prior Auth, founder admin, workspace and editor browser regression: 10/10 passed with local fake provider and final eight-template choices.
- New operations browser flow: 1/1 passed in clean extracted project, with registered fictional user, MFA, Forge starter creation, managed request, CRM, product and stock adjustment, responsive viewport and cross-origin denial/language navigation. An initial clean browser run hit a client-navigation timing race before submission; test now waits for workspace navigation and confirms the mutation response. Rerun passed.
- Inspected operations mobile screenshot and previous regression layouts. No missing imports or src/src nesting. Full and optional V0.22-only update archive contain the same final source when overlaid on exact V0.22.

All tests are local; PostgreSQL runs in an embedded fixture and the authentication/REST/storage provider is fictional. Stripe requests were not sent to Stripe; signed webhook validation, expected price and ledger transitions are covered locally. No domain/DNS/certificate, live Vercel deployment, real cloud SMTP, real customer data or live payments were tested or modified. Local tests do not establish production compliance, security certification or commercial readiness. Provider integrations, real-host deployment protection and rate limits, privacy/fiscal review, independent audits and backup/restore remain required. See OPERATIONS.md.
