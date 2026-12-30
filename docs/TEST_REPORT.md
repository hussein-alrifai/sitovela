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
