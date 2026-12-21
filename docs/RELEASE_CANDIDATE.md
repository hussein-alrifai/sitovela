# SitoVela V0.52 — installation and controlled validation

**21 December 2026 · Private development release candidate**  
Current deployment: https://sitovela.vercel.app. No domain purchase or new SMTP setup is required to install this update.

## Milestones delivered

| Version | Implementation | What remains to be verified externally |
|---|---|---|
| 0.45 | Versioned development terms acknowledgement, account/site data downloads and deliberate optional analytics choice | Controller identity, final legal documents, notice and storage choices reviewed for actual use |
| 0.46 | Privacy-rights request inbox, manual review workflow, identity-erasure completion guard | Complete operational data inventory, actual rights fulfilment, lawful retention and secure provider deletion |
| 0.47 | Scoped release endpoints, privilege/MFA verification, baseline response security headers and threat-model checklist | Independent security review and hosted permission/abuse testing |
| 0.48 | Automated selected-route accessibility checks and local navigation budget; language-switch label fix | Manual assistive-technology testing and hosted performance measurements |
| 0.49 | Local database backup/restore test; recovery and incident runbook | Actual hosted backup and isolated restore including Storage |
| 0.50 | Time-limited pilot invitations and separately authorized feedback participation | Protect the actual hosted deployment and select consenting pilot participants |
| 0.51 | Pilot issue submission, severity and founder triage with replies | Run a real pilot, resolve blockers and retest |
| 0.52 | Founder release evidence centre (10 manual checks), cumulative verification and rollout guide | Obtain all genuine launch evidence; no launch switch or real payments |

V0.52 retains the V0.44 pricing, brand, editor, public templates, business modules and existing feature flags. Completing implementation milestones does not mean completing legal, tax, security or commercial authorization.

## 1. Prepare and update Supabase

This update assumes V0.44 is installed and its verifier passed. Use the same Supabase project. Protect the development deployment; pause test submissions during maintenance. Export/verify a backup of the existing database and separately back up any uploaded objects to secure storage. Do not copy real data or credentials into the source repository.

1. Supabase → SQL Editor → New query.
2. Run the entire `SitoVela-v0.52-Upgrade-From-v0.44.sql` once. In the full archive this is `supabase/migrations/20261221_045_052_release_candidate.sql`.
3. New query: run `SitoVela-v0.52-Verify-Upgrade.sql` (archive: `supabase/verify-v0.52.sql`).

Expected **one row**:

| Column | Expected |
|---|---|
| private_tables | 6 |
| scoped_rpcs | 6 |
| launch_checks | 10 |
| private_tables_locked | true |
| functions_scoped | true |
| all_private_tables_locked | true |
| unique_request_guard | true |
| previous_order_guard | true |
| all_checks_passed | true |

The six new tables are private, not in the public schema. No new Storage bucket. No new secrets. Do not rerun previous migrations, recreate the founder user or drop old tables. The upgrade was tested with an existing published site and repeated without resetting manual evidence. If the query reports an error, a different count or any false value, stop and send the full result.

## 2. Update the existing GitHub repository

Choose **one** archive: `SitoVela-v0.52-Update-From-v0.44.zip` if your repository matches V0.44; otherwise the full `SitoVela-v0.52-Release-Candidate.zip`. Both contain files rooted at the existing repository's root. Extract locally; never upload the ZIP itself to GitHub. Keep .git, private .env files, and your own modifications. Merge the extracted folders into the root that already contains package.json. Do not create src/src. Commit all changed files including package-lock.json and hidden configuration files; GitHub Desktop or CLI is preferable to the browser upload.

Optional local validation using Node 24:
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
```
The browser tests use the locally built project and a fictional provider, not your actual Supabase. Run mock-provider suites sequentially because they share ports.

Verify Vercel's build log reports sitovela@0.0.52. On your existing Vercel address inspect /api/health: version "0.52", commercialLaunch false. If protected, authenticate to the hosting access gate first.

## 3. Vercel environment

Keep existing V0.44 values, including your verified origin and actual Auth settings. New flag (default demo):

| Variable | Protected test deployment |
|---|---|
| RELEASE_MODE | live |

Save and redeploy. Set this only after the migration and verification. This flag gates the application routes/API; it does not revoke database RPC grants. Database authorization remains enforced independently. The account privacy centre additionally requires functioning live Auth and WORKSPACE_MODE=live. The founder release centre additionally requires ADMIN_MODE=live, an existing founder role and AAL2 (authenticator step-up).

Check existing settings if they are missing:
- AUTH_ALLOWED_ORIGIN=https://sitovela.vercel.app (no trailing slash)
- AUTH_PRIVACY_URL: existing reviewed test privacy URL; use the actual accessible localized notice. Do not falsely assert an email configuration is ready: AUTH_EMAIL_CONFIRMATION_READY=true only if confirmation/recovery actually work.
- LEGAL_CONTACT_EMAIL: a real monitored address for direct requests; LEGAL_TEST_NOTICE_REVIEWED=true only after the development notice has genuinely been reviewed. These are existing settings, not final legal approval.
- Never expose SUPABASE_SERVICE_ROLE_KEY, SMTP or Stripe secrets in Git or NEXT_PUBLIC variables.
- Keep BILLING_MODE / CONNECT_MODE and PUBLIC_CHECKOUT_MODE limited to their existing demo/test modes. Do not use production Stripe keys. Leave custom domains disabled until you buy and verify one.
- No new domain, SMTP provider or API credential required.

## 4. Verify the actual hosted test environment

Before inviting anyone: configure deployment protection for **all applicable deployments**, including the canonical sitovela.vercel.app alias, or keep development local until you have a suitable option. Verify from a signed-out browser and second device, including direct published-site and API paths. A private GitHub repo, robots.txt, noindex and the in-app pilot invitation do not themselves protect the hosted deployment. Review Supabase signup settings and avoid exposing real data through published public RPCs. See OPERATIONS_RUNBOOK.md. Do not publish real customer information.

### Account privacy and downloads

1. Sign in with an authorized fictional customer, open Account → Privacy & private beta (/en/account/privacy or /it/account/privacy).
2. Open and review the development terms/privacy notices, tick the acknowledgement and record it. The saved version/time is a receipt, not acceptance of final commercial terms or consent to unrelated processing.
3. Verify MFA in Account; return to privacy centre. Download account JSON. Only your account should appear. An owned workspace may also be exported as a separate limited JSON (draft, published snapshot and media metadata; not files, CRM or full backup).
4. Submit a fictional privacy request (e.g. access/rectification). Review it in founder console; test cancellation of an outstanding request. For erasure, test submission with its explicit acknowledgement. Do **not** delete a real Auth user during this test.

### Pilot invitation and feedback

1. Sign in as founder, verify your authenticator. Administration → Release control centre (/en/admin/release, /it/admin/release).
2. Open Pilot invitations; enter the pilot's verified test email and 1–30 days validity. No automatic invitation email is sent. Grant hosting access separately, if appropriate.
3. Sign in as the invited test user, acknowledge current terms, verify MFA and accept the invitation. Submit feedback (category, severity, title, reproduction steps and expected/actual result).
4. As founder open Pilot feedback, record reviewing and resolve/decline only with a documented response. The customer should see that response. Revoke a pilot invite; it must disable further pilot feedback, not automatically delete the user or strip their workspace rights. Remove hosting access separately.
5. In Privacy queue, record reviewing and a response for the test request. Erasure completion cannot be recorded while the Auth identity exists; the manual runbook governs actual deletion. The admin screen cannot erase records by clicking a status.
6. In Release evidence, verify 10 items start pending on a new install. Record only actual evidence or a blocker. Do not mark an unperformed hosted check as recorded. This screen never enables launch.

### Analytics behaviour changed

If ANALYTICS_MODE=aggregate and the specific public site has opted in, open a published preview in a fresh browser. Statistics must be off by default. Allow statistics deliberately; subsequent page views may be counted. Decline/withdraw on the same display; later views must not count. Preference is saved per site/browser in localStorage. No visitor identifier or marketing cookie is introduced. Counts are approximate/repeatable; they are not unique visitors, conversions or verified traffic. Provider logs remain separate. Verify actual deployment behaviour with a clean browser.

## 5. Pause/rollback, external checks and next decision

If the release centre is failing, set RELEASE_MODE=demo and redeploy. If analytics is a concern set ANALYTICS_MODE=demo and redeploy. Keep access protection and all existing data. An application flag is not an emergency revocation of direct provider API access; if database access itself must be suspended, investigate with the provider and an authorized operator. The migration is additive; do not casually drop the new tables, undo grants, truncate tables or delete customer records to roll back. Restore an earlier V0.44 Git commit only if necessary, with the old analytics mode disabled (V0.44 did not have this visitor preference mechanism). Investigate privately before reopening.

Read [PRIVACY_OPERATIONS.md](PRIVACY_OPERATIONS.md), [OPERATIONS_RUNBOOK.md](OPERATIONS_RUNBOOK.md), [SECURITY_REVIEW.md](SECURITY_REVIEW.md), and [TEST_REPORT.md](TEST_REPORT.md) in the full archive. V1.0 is a **separate decision** after real legal, privacy, security, accessibility, performance, backup, hosting, payment, pilot and tax checks. No independent review, hosted backup restore, actual Stripe test account, SMTP change or commercial deployment has been completed by this release.

Official references for the external checks:
- GDPR text: https://eur-lex.europa.eu/eli/reg/2016/679/oj
- Italian Garante cookie guidance: https://www.garanteprivacy.it/temi/cookie
- Supabase backup guidance: https://supabase.com/docs/guides/platform/backups
- Supabase user management and deletion: https://supabase.com/docs/guides/auth/managing-user-data
- Vercel deployment protection: https://vercel.com/docs/deployment-protection
