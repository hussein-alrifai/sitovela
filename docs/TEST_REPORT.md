# V1.01 SitoConTe verification — 31 December 2026

- `npm run check` passed (ESLint, TypeScript, 138 unit tests including four platform-domain checks, four smoke-runner tests, and optimized Next.js build). Final lint and production build rerun after responsive header and export filename adjustments.
- Three local authenticated HTTP tests passed with the fictional Supabase-compatible provider: founder launch access, alias/publication/enquiry and CRM workflow, Stripe test webhook rejection of live/invalid events.
- Built-server HTTP test used local simulated Host headers and confirmed both legacy host redirects, exact HTTPS destination and preserved alias/query, unredirected API, V1.01 health with commercialLaunch:false, and new English branding in rendered HTML.
- All 24 SQL files are byte-identical to V1.00; no SQL upgrade. The previous database suite passed in V1.00 but was not repeated for this application-only release.
- Full browser UI, actual domain HTTPS, Vercel deployment, Supabase settings, SMTP/Resend and Stripe provider connectivity remain unverified. Local Chromium executable was unavailable; mobile appearance requires hosted testing. No actual provider messages or payments sent. No commercial launch approval.

Historical results apply to earlier versions only.

# V1.00 verification — 31 December 2026

- `npm run check` passed: ESLint, TypeScript, 134 unit tests in 19 files, four smoke-runner tests and the production Next.js build (107 static pages, dynamic launch route and API).
- `npm run test:database` passed: 108 reported database checks across the full existing SQL regression suite, including migration reapplication and verification guards. No new database migrations.
- Three isolated Playwright HTTP integration tests (no Chromium UI) passed against the built app and a fictional Supabase-compatible provider: founder launch access requires verified founder MFA, anonymous/customer/AAL1 denial, same-origin and strict request validation, disabled optional email delivery, readable alias/publishing/unpublishing and enquiries/CRM, and refusal of invalid or live Stripe events.
- The full Chromium browser suite, actual Vercel deployment, actual Supabase and Resend delivery, Stripe provider operation and independent security/legal/fiscal checks remain pending. No live credentials were used, real email sent or payments made. Provider email behavior is unit tested using mocked fetch, not actual delivery. The optional fixed-inbox test is not a production transactional email or durable rate-limiting system.
- Archive audit: root-relative paths, no dependency/build folders, no new migration, and cumulative patch overlays the V0.91 snapshot byte-for-byte to match complete V1.00 source (including prior hotfixes).

Historical verification notes follow.
 
# V0.75 verification — 30 December 2026

- ESLint, TypeScript, 110/110 unit tests, 4/4 smoke-runner script tests and production Next.js build passed. An initial build rejected the short entry page because it had no root layout; corrected it to an HTTP redirect route handler, rebuilt successfully and tested the route.
- 93 prior database assertions passed (full previous regression suite); 9 new sandbox/alias checks passed against the final additive migration, including scoped access and grants, preserved manual plans, enrollment, disabled mode, idempotency, stale/canceled observations, past-due grace, terminal restoration, blocked downgrades, founder retry, unique alias, publication isolation, migration reapplication and all_checks_passed verifier. Existing published snapshots and protected resource guards are retained.
- Four local HTTP integration tests against the production build and fictional Supabase-compatible provider passed: short alias reservation with styled starter, unpublish 404/publish redirect/actual destination and unpublish again; simulated webhook signature invalid/live event rejection and accepted signed irrelevant event; both MFA-aware and email-only recovery. Signed real Stripe subscription deliveries, real sandbox renewals, hosted Supabase and Vercel execution have not been tested for this release. SQL transition tests supply provider observations directly to the restricted service RPC; they are not end-to-end Stripe tests. The full browser UI suite was not rerun and new UI controls need manual hosted/mobile testing.
- No real payments, Stripe live credentials, custom domain registration, email changes or commercial launch authorization. New recurring values are sandbox-only monthly equivalents, not revenue. Cancel/re-subscribe is supported; in-place Stripe plan changes/proration, independent grace scheduling and forced production suspension are still not implemented. Aliases redirect to the UUID URLs rather than rewriting navigation. Layout variants reuse original template artwork/identity. Existing QA catalogue version remains V0.60, app build V0.75.

Historical results below apply to earlier versions only.

# V0.61 verification — 30 December 2026

- ESLint, TypeScript, 109/109 unit tests and 4/4 smoke-runner script tests passed.
- Production Next.js build passed (105 static pages; dynamic routes generated). Initial local compilation failed because a temporary dependency symlink pointed outside the Turbopack project root; rebuilt using local dependency directory successfully. No deployment configuration changes were needed.
- Two isolated HTTP integration tests against the production build and fictional Supabase-compatible provider passed: verified MFA enrolment, missing/invalid TOTP denial, consumed recovery OTP rejection, unchanged old password after failure, successful recovery with both codes, rejection of old password after successful reset, preserved factor, and email-only recovery. Both localized reset responses contain the new input. The mock provider now enforces the same AAL2 password-update requirement that caused the hosted incident.
- No real Supabase recovery or email delivery was tested. Browser interaction, database suite and full unrelated browser regression were not rerun for this patch. Hosted validation remains required; no commercial launch authorization.

The previous V0.60 results below describe the previous build only.

# V0.60 verification — 21 December 2026

All test execution used local software and fictional accounts, including a simulated Auth/REST provider. A hosted checkout/real Stripe, email delivery, cloud Supabase, Vercel settings, real DNS/SSL, real hosted backup/Storage restoration, commercial entitlements, fiscal submission and actual pilot participants were not verified.

## Results

- Node 24, ESLint, generated route types and TypeScript: passed. Next.js 16.5.3 production build passed. 107/107 unit tests across 16 files, plus 4/4 read-only smoke runner script tests.
- Embedded PostgreSQL-compatible fixture: 93 checks passed (13 tenant, 14 access, 12 admin, 14 builder, 13 operations, 10 commerce/growth, 9 release, 8 validation). New migration preserved existing records, 41 QA cases, two private tables, scoped authenticated-only RPCs and MFA checks, denied direct app-role table access, strict scopes, build separation, retest conflict/replay guards, history and migration reapplication. V0.60 verifier returned 2 private tables, 2 scoped RPCs, 41 cases, all booleans true.
- Browser tests: 67/67 final passing across suites (52 public routes/preview, 10 auth/team/tenant/admin/editor, 1 operations, 1 commerce/growth, 1 prior release, 1 new QA centre, 1 new pause controls). QA scenario tests local vs mock-hosted evidence, different deployment key denial, MFA and ordinary user denial, CSRF, malformed JSON, archive, exports, bilingual mobile rendering and search. Pause scenario verifies registration denial, public booking/growth pause and existing verified-account access. First pause assertion incorrectly looked for business name as static text rather than a prefilled input; corrected the locator and reran successfully.
- Selected axe scans for public home/pricing, privacy and release centre, new QA centre showed no violations under test configuration. These are limited automated checks, not a complete accessibility audit. Public local performance budget checks passed. No actual hosted Core Web Vitals or independent audit.
- The HTTP smoke runner against the actual locally running production build passed 53/53 GET checks, with zero failures or blocks. Two initial local attempts could not connect due to the isolated process/network start context (and system network-interface restrictions without explicit loopback); same-process loopback retest passed. No remote smoke check or bypass token was used.
- Manual handbook and in-app checklist correspond to 41 scenarios. The local/mock results cannot count toward hosted readiness; Vercel deployment ID and commit hash bind each hosted evidence set to its deployment. Earlier builds remain archived. The summary is a manual readiness aid, not launch authorization.

See VALIDATION_INSTALL.md and VALIDATION_HANDBOOK.md for installation, actual provider checks, and what remains blocked or unverified. V0.60 is an extension of the original 52 development milestones, not a commercial launch.
