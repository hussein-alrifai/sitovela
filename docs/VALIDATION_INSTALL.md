# SitoVela V0.60 — Installation and configuration
21 December 2026 | Upgrade from V0.52 | Controlled validation only

**Current website:** https://sitovela.vercel.app  
**Start here before following the Validation Handbook.** Keep the existing GitHub repository, Vercel project, Supabase project, and founder account. You do not need a purchased domain, new SMTP service, Stripe account or additional secret to install V0.60. Those integrations still need genuine testing before commercial launch.

## 1. What the next eight versions deliver

| Version | New implementation |
|---|---|
| 0.53 | Redacted private deployment configuration diagnostics. |
| 0.54 | Optional registration pause and public test-action pause; existing accounts and records remain. |
| 0.55 | Tighter request body validation, rate-limit feedback, generic failure responses and QA error references. |
| 0.56 | Founder-only QA database, MFA-protected scoped RPCs and protected installation verifier; retains earlier records; deployment-isolated evidence and replay/conflict guards. |
| 0.57 | Bilingual catalogue of 41 concrete validation scenarios, separated local/hosted results and retest history. |
| 0.58 | Founder validation dashboard, release-evidence summary and JSON exports. |
| 0.59 | 53-request read-only HTTP smoke runner for the local or authorized Vercel deployment; CI coverage. |
| 0.60 | Cumulative validation release, operational handbook and regression suites. |

These are eight implementation milestones, not eight separate upgrades. This release extends the original V0.52 roadmap; it is **not V1.0 or a launch switch**. The previously approved design, pricing, templates, account model and feature scope remain.

## 2. First: protect and save the current state

- Open GitHub and note or copy the working V0.52 commit SHA. If you have personal source edits, save them in a separate commit/branch before replacing files. Confirm the current deployment /api/health returns the version you expect.
- Vercel → your existing SitoVela project → Settings → Deployment Protection. Make sure unauthorized users cannot access **all intended test deployments**, including the canonical sitovela.vercel.app alias, unique deployment URLs and published-site paths. Options depend on your Vercel plan. If suitable protection is unavailable, test locally or in an authorized protected environment rather than opening a real public pilot.
- Supabase → Authentication → sign-in/signup settings: restrict new user signup while preparing; preserve existing verified accounts. Don't rely on a private GitHub repo, robots.txt, noindex or a pilot invitation as access protection. Public RPCs intentionally expose published snapshots; keep all published test content fictional.
- Record the dates and backup locations. Use your plan's supported DB backup/export and separately export Storage objects (a database backup contains metadata, not the actual files). Store encrypted backups privately. If you cannot restore a backup, you do not yet have a validated recovery plan.

## 3. Supabase: install the additive migration

If the V0.52 migration was **not** installed and verified, first follow its installation guide; do not jump directly from V0.44 or older to this incremental SQL. If already installed, do not rerun previous migrations.

1. Open the **same** SitoVela Supabase project → SQL Editor → New query.
2. Open `SitoVela-v0.60-Upgrade-From-v0.52.sql` in a text editor. Copy the full text, paste and Run. This is equivalent to `supabase/migrations/20261221_053_060_validation.sql` in the archive.
3. New query → paste and Run `SitoVela-v0.60-Verify-Upgrade.sql` (archive: `supabase/verify-v0.60.sql`). It is read-only and returns **one row**:

| Column | Expected |
|---|---|
| private_tables | 2 |
| scoped_rpcs | 2 |
| qa_cases | 41 |
| all_private_tables_locked | true |
| functions_scoped | true |
| replay_guard | true |
| prior_guards | true |
| previous_launch_checks | true |
| all_checks_passed | true |

Two new private tables in sitovela_private: qa_cases and qa_attempts. No new public tables or Storage bucket. No new Auth user or founder bootstrap. The migration is additive and intended to preserve all previous business records. The verifier checks catalogued structures/grants, not actual hosted email delivery, access, or data correctness. If any SQL error/value is unexpected, stop, record the error without credentials and send the full verifier row. Do not drop tables, turn off RLS, or re-grant broad access.

## 4. GitHub: update the existing repository

Choose **one** source ZIP:

- **Update-only:** SitoVela-v0.60-Update-From-v0.52.zip, if your repository matches V0.52 (recommended for the usual incremental workflow).
- **Full:** SitoVela-v0.60-Validation-Release.zip, if you need the complete source or are reconstructing the repository.

Extract locally first — don't upload the ZIP itself. GitHub Desktop is the simplest reliable workflow on Windows:
1. Open GitHub Desktop → select your existing sitovela repository → Repository → Show in Explorer. Save any personal changes. Confirm you're on the intended branch.
2. Extract the archive in a temporary directory. Copy its contents **into the existing root** (the directory with package.json). Allow replacement of changed files only, preserve .git, your private environment files, and your own reviewed changes. src, public, supabase, tests and docs belong immediately inside the root. Do not copy src into src or put the whole ZIP inside src. Do not upload node_modules, .next, credentials or smoke evidence.
3. Review the change list, including package-lock.json and configuration files. Confirm root package.json version = 0.0.60. Commit with message `SitoVela V0.60 validation release` and Push origin.
4. Vercel → Deployments → open the deployment for this commit. Framework Next.js; Root Directory repository root; install npm ci; build npm run build; Node 24.x. Read the actual build log. A warning about another selected Node version overridden by engines is not necessarily a failure. A TypeScript/build error is a failure; send the complete first error and commit SHA.
5. The deployment should be Ready. Authenticate through its hosting gate and open https://sitovela.vercel.app/api/health. Expected status "ok", version "0.60", commercialLaunch false (stage depends on APP_ENV).

## 5. Vercel: verify existing environment variables

Settings → Environment Variables in the environment you actually use. No new required secret; don't erase earlier values. Never paste the value of a secret into a screenshot, support chat, source code, environment name or NEXT_PUBLIC_ variable. Do not connect real Stripe live keys.

| Variable | Value/action for protected testing |
|---|---|
| SUPABASE_URL | Existing SitoVela project HTTPS URL |
| SUPABASE_PUBLISHABLE_KEY | Existing publishable or legacy anon key, not secret/service key |
| SUPABASE_SERVICE_ROLE_KEY | Existing server-only key for media, test bookings, checkout or live leads |
| AUTH_ALLOWED_ORIGIN | https://sitovela.vercel.app (exact; no trailing slash) |
| AUTH_PRIVACY_URL | https://sitovela.vercel.app/it/privacy after checking reviewed notice and contact |
| AUTH_EMAIL_CONFIRMATION_READY | true ONLY after correct six-digit templates and actual confirmation/recovery delivery verified |
| AUTH_MODE | live only when its prerequisites are genuine; otherwise demo |
| WORKSPACE_MODE, ADMIN_MODE | live after workspace migration and founder-role setup |
| BUILDER_MODE, PUBLISH_MODE, MEDIA_MODE | live when corresponding facilities are verified; publishing fictional test content only |
| OPERATIONS_MODE, GROWTH_MODE, RELEASE_MODE | live after each migration/verifier; release + admin + auth/workspace required for QA |
| LEGAL_CONTACT_EMAIL | A genuine, monitored email you control |
| LEGAL_TEST_NOTICE_REVIEWED | true only when you have reviewed the actual test notices/provider setup |
| LEAD_INTAKE_MODE | demo until controlled intake readiness; live requires origin, privacy URL, hash secret and service key |
| LEAD_ALLOWED_ORIGIN | https://sitovela.vercel.app if enabling live leads |
| LEAD_PRIVACY_URL | Actual reviewed notice URL if enabling live leads |
| LEAD_HASH_SECRET | Existing random secret ≥32 characters if enabling live leads |
| PUBLIC_BOOKING_MODE | test only during controlled booking test, otherwise demo |
| PUBLIC_CHECKOUT_MODE | test only during controlled commerce test, otherwise demo |
| ANALYTICS_MODE | aggregate only for a controlled consent test, otherwise demo |
| BILLING_MODE | demo until optional Stripe sandbox; then test only |
| CONNECT_MODE | demo until optional Stripe Connect sandbox; then test only |
| CUSTOM_DOMAIN_ROUTING | demo until you deliberately buy/verify a domain and configure routing |

Existing AUTH_MODE may be live if its prerequisites have already been correctly tested. If you have not modified the OTP templates, don't mark email ready merely to unlock the site. Review Authentication → email settings in Supabase; see Section 4 in the Validation Handbook. Existing verified identity and new registration are different checks.

### New optional controls

For initial protected deployment, set:

```text
REGISTRATION_MODE=closed
PUBLIC_TEST_ACTIONS=paused
```

- REGISTRATION_MODE=closed blocks new accounts at SitoVela's app entry point, while sign-in, recovery and existing records are unaffected. Separately disable new user signup in Supabase. An invalid app value also fails closed. The default if absent is open, preserving V0.52 configuration behavior.
- PUBLIC_TEST_ACTIONS=paused disables app-level public booking, test checkout/quotes and counting aggregate analytics. It does **not** disable ordinary published content, contact intake, external Stripe webhooks or direct provider RPC access. The default if absent is enabled to preserve old behavior. An invalid value also pauses actions.
- For a deliberately authorized test, set REGISTRATION_MODE=open and/or PUBLIC_TEST_ACTIONS=enabled and turn on only the specific feature flag(s). Keep the deployment protected during this period. Reclose registration in Supabase and the app immediately after the authorized trial if not needed. Test later restoration deliberately.
- Every Vercel environment variable change requires a **new deployment** to become effective. Save, Redeploy, then confirm canonical alias points at the new deployment. Each redeploy is a new validation target: earlier passes are retained as archives, not automatically copied. Plan phases and test on a stable representative configuration rather than redeploying between each test. Pause-control proof comes from the two configurations and should reference the prior archive; never say a disabled integration was tested on the current deployment.

### Confirm the validation centre

Sign in with the existing founder account → Account → verify your authenticator (TOTP) → Administration → Validation centre or open:

- https://sitovela.vercel.app/en/admin/qa
- https://sitovela.vercel.app/it/admin/qa

Expect 41 cases, latest outcome counters, configuration diagnostics and database guards. Local results and hosted results are different. With the Vercel-provided Git commit SHA and deployment ID, the app hashes their values into the build identifier; the latest hosted evidence for that identifier starts empty. If it says local-only, check Vercel project's system environment variable exposure and that the deployment is Git-connected, then redeploy. The platform supplies VERCEL_GIT_COMMIT_SHA and VERCEL_DEPLOYMENT_ID. **Do not invent values**, and don't set manual overrides to simulate a hosted success.

Status "Configured" means expected settings/prerequisites are present, NOT that a provider actually works. Unknown email/protection and intentionally paused/off modules require manual checks. The QA centre is for the founder with verified MFA; unrelated accounts must receive denied/not found and founder without MFA must see step-up rather than data.

## 6. Optional local and hosted automatic checks

In the root of the extracted repo, use Node 24.x (confirm `node -v`), then:

```bash
npm ci
npm run check
npm run test:database
npx playwright install chromium
npm run test:e2e
npm run test:auth-live
npm run test:operations-live
npm run test:growth-live
npm run test:release-live
npm run test:qa-live
npm run test:pause-live
```

These tests use local software and fictional accounts, not your actual provider. Run the mock-provider browser suites sequentially (shared ports). On Linux, Chromium may require its system dependencies. Do not add real credentials to these fixtures.

After a successful build, run `npm start -- --hostname 127.0.0.1 --port 3105` in one terminal and in another:
```bash
npm run smoke -- http://127.0.0.1:3105 --report local-smoke.json
```

On an **authorized** hosted release:
```bash
npm run smoke -- https://sitovela.vercel.app --report hosted-smoke.json
```
The 53 checks use GET only, no logins, no writes, no cookies persisted and no rendering of page text. They inspect HTTP status, version, response headers, localized routes, 404, signed-out redirects and robots behavior. If deployment protection denies the request, that is expected. Do not disable protection to pass a smoke check. Use authenticated manual browser checks, or an approved, scoped Vercel automation bypass header in your private shell (`VERCEL_AUTOMATION_BYPASS_SECRET`, never place the secret in the URL or command history; consult Vercel below, revoke/rotate after use). Keep JSON reports out of Git. The script refuses to overwrite an existing report; choose a fresh name. The smoke check is not independent proof of security or speed, and it does not exercise logged-in or payment flows.

## 7. Start the handbook — do not open public sales

First perform Stage A (installation/protection/health) and Stage B (public experience). Record each result in the Validation centre. Then test authorized accounts and workspace journeys, and work toward the actual hosted evidence review. Any failed isolation, unexpected money movement, exposed credentials or unresolved critical error stops the pilot. Payment sandbox and custom domain can remain explicitly blocked until you're ready for them; blocked is not passed.

If deployment breaks: keep hosting protection, pause signup/test actions; disable the affected feature mode, redeploy; restore known-good V0.52 source if necessary without deleting new tables. Earlier V0.52 code does not enforce the new app pause flags, so close provider signup and keep hosting protected first. Never restore a database over an active database during casual rollback. See docs/OPERATIONS_RUNBOOK.md for recovery steps.

Official references:
- Supabase backups: https://supabase.com/docs/guides/platform/backups
- Supabase SMTP: https://supabase.com/docs/guides/auth/auth-smtp
- Supabase email configuration: https://supabase.com/docs/guides/auth/auth-email-templates
- Vercel deployment protection: https://vercel.com/docs/deployment-protection
- Vercel automation bypass: https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-for-automation
- Vercel system variables: https://vercel.com/docs/environment-variables/system-environment-variables
- Existing deployment guides: docs/AUTH.md, docs/BUILDER.md, docs/OPERATIONS.md, docs/GROWTH.md, docs/RELEASE_CANDIDATE.md.
