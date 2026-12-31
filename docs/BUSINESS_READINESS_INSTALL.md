# SitoVela V0.77–V0.90 — Business readiness
**Cumulative installation from V0.76 · 31 December 2026**

## Before deploying
- This is a private development release. It does not enable commercial registration, actual payments, invoicing, traffic measurement, or production email delivery.
- Keep the existing SitoVela GitHub repository, Vercel project, Supabase project, environment values and existing customer sites. Do not initialize a new database or remove existing tables.
- Take a database backup using your existing trusted backup procedure. Keep V0.76 source available for application rollback.
- The migration is additive. It creates two private test enquiry tables and five scoped enquiry RPCs plus one service-only sandbox lifecycle wrapper. No existing records or plans are edited.

## Deploy in this order

1. Supabase → SQL Editor → New query. Run **SitoVela-v0.90-Upgrade-From-v0.76.sql** exactly once. The equivalent source is `supabase/migrations/20261231_083_089_enquiries_lifecycle.sql` inside the ZIP. Stop if SQL returns an error. Reapplication is tested, but do not rerun repeatedly to hide errors.
2. Run **SitoVela-v0.90-Verify-Upgrade.sql** in a separate SQL query; expect one row:

| private_enquiry_tables | scoped_enquiry_rpcs | service_only_writes | published_flag | prior_plan_guards | all_checks_passed |
| --- | --- | --- | --- | --- | --- |
| true | true | true | true | true | true |

3. In Vercel → Project → Settings → Environment Variables, add the following **Production** variable, if you want to test the new visitor contact form:
   - `PUBLIC_ENQUIRY_MODE=test`
   - Leave absent or set `disabled` if you do not want any public submission. Existing `PUBLIC_TEST_ACTIONS=paused` overrides this feature. Existing `AUTH_MODE=live`, `WORKSPACE_MODE=live`, `BUILDER_MODE=live`, `PUBLISH_MODE=live`, `OPERATIONS_MODE=live` and configured server-only Supabase service role key are required for submission.
   - No new secrets. Do not expose a service role key as a NEXT_PUBLIC variable. Do not activate production payments. Keep Resend paused if that is your current preference.
4. Extract the **update ZIP** and overlay its contents onto the existing repository root. Do not upload the ZIP itself; do not make a nested src/src directory. The full ZIP is an alternative clean source snapshot. It is not necessary to upload both.
5. Commit and push. Check the Vercel build. Redeploy after environment changes if they were made after the build.
6. Open https://sitovela.vercel.app/api/health and check version **0.90**, status ok, commercialLaunch false.
7. Open https://sitovela.vercel.app/s/beepure in a private window. Confirm the readable address remains in the browser.

## New feature acceptance checklist

| Version | Verify as |
| --- | --- |
| 0.77 | Customer: dashboard counts show projects, seats, invitations, effective plan; search existing websites by name. |
| 0.78 | Customer: create a separate fictional draft through Details → Design → Review. Choose a template and layout. Confirm it remains private. |
| 0.79 | Customer: edit a heading, wait for Saved, undo and redo, wait for Saved. Duplicate a non-home page with a new title and slug, reorder pages. Verify plan limits. Undo history is only available in the current editor session, up to 12 changes. |
| 0.80 | Customer: add a section group (services/prices, products/gallery, FAQ/CTA), select a layout preset, reorder items. Verify existing section and page limits. |
| 0.81 | Customer: Pages → set description and inspect draft sharing preview; publish a test site then view HTML metadata. Existing Growth SEO overrides draft text where present. Indexing remains disabled. Social networks may not fetch previews for protected or blocked deployments. |
| 0.82 | Customer: Commerce & growth → Analytics (requires existing GROWTH_MODE=live and ANALYTICS_MODE=aggregate to record test views). Enable a published test site, use the existing consent option, switch 7/30 days and website filters, export JSON. Counts are approximate aggregate UTC page views, not unique visitors. |
| 0.83 | Owner with MFA: Business operations → Contacts → Website enquiry inbox → Enable a published fictional site. Open its public Enquiries page. Use fictional alias, demo@example.com and test message only. Submit; confirm it appears in the inbox. Disable opt-in and verify form becomes inaccessible. |
| 0.84 | Owner: filter New enquiries, convert one to a lead, verify one CRM contact appears. Repeating resolution must not duplicate it. Archive separate enquiry. Search contacts and filter stages. Read access is scoped; writes require MFA. No emails are sent. |
| 0.85 | Professional or Business test customer: create staff profile and future availability. Enable booking tool on published site. Filter service / staff as a visitor and submit test request. Confirm or decline as owner. Check disabled staff does not appear in available slots. |
| 0.86 | Business test customer: create products, adjust stock, verify low-stock (1–5) and out-of-stock filters. Ensure stock movements remain accurate. Do not downgrade when active products make a downgrade invalid. |
| 0.87 | Owner + MFA: test billing → compare Essential / Professional / Business and select monthly/annual. Without Stripe configured, checkout remains disabled. If configured with test credentials only, verify same pending plan can resume and different plan is blocked. |
| 0.88 | Founder: Stripe test webhook must reject invalid signatures and mismatched session/subscription metadata. Real payments remain disabled. |
| 0.89 | Founder: only a deliberately enrolled fictional workspace with BILLING_ENTITLEMENTS_MODE=test may adjust its plan from signed test subscription events. Replays processed while automation was off do not apply after enabling. Test downgrade, cancellation and blocked restoration, never by deleting customer data. |
| 0.90 | Founder: Administration → Founder operations → Sandbox subscription oversight. Verify simulated monthly equivalent, active test subscriptions, past due counts, and review filters. These are not real revenue. Workspace display is limited to 100 newest records; totals are from the ledger. |

## If an issue occurs
- Do not blindly change environment values, database permissions or plan guards.
- Capture the step, the exact user role, error/status and Vercel/Supabase logs. Redact secrets and personal information.
- If the upgrade SQL fails, stop before deploying.
- If the verification row is not entirely true, stop before deploying.
- If only the public enquiry tool is causing trouble, set PUBLIC_ENQUIRY_MODE=disabled and redeploy. The inbox records remain private.
- A V0.76 application rollback can coexist with the additive schema. Do not drop the new tables; records may already exist.
- The existing 41-case validation catalogue remains schema-versioned 0.60, while app health now reports 0.90. Record V0.77–0.90 supplemental evidence separately. Local tests are not hosted acceptance evidence.

## Launch restrictions that remain
- Real payments, delivery and billing tax review, public signup release, production transactional email, legal documents and privacy retention/deletion processes, external security review, production domain and hosted backup restore checks are not complete.
- Enquiries accept only example.com test addresses, with a cap of 20 submissions per workspace/hour and 500 retained test enquiries per workspace. Do not use real customer information; this sandbox does not implement a production retention or consent policy.
- Commercial launch flag stays false; no new real-money functionality.
