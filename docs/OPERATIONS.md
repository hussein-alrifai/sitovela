> V0.75 note: sandbox entitlement automation is now opt-in. See COMMERCIAL_SANDBOX_INSTALL.md for the new lifecycle and installation before using the historical procedures below.

# SitoVela V0.33 — installation and controlled testing

**Release 21 December 2026.** This is a cumulative development release of V0.22.1 and V0.23–V0.33, not authorization to accept real customers, real card payments or issue fiscal invoices. Your current canonical URL is **https://sitovela.vercel.app**. A purchased domain is not necessary.

## What changed

| Version | Implemented | Boundary |
|---|---|---|
| 0.22.1 | Italian/English privacy, cookies and development terms, linked from footer | Test notice; legal/contact/retention review still required |
| 0.23 | Forge and Pulse, completing eight structured builder templates | Preview illustrations aren't automatically published |
| 0.24 | Choose a template when creating a project; atomic creation + initial draft | Existing projects unchanged |
| 0.25 | Managed project request and founder status workflow | Founder reviews and delivers work; no automatic estimate/charge |
| 0.26 | Custom hostname claim, manually verified association and routing | DNS, Vercel attachment, SSL external; no domain purchase/provisioning |
| 0.27 | EUR subscription selection, Stripe test Checkout integration | Test keys only; no real charge or entitlement change |
| 0.28 | Signed webhook, idempotent reservation/event handling, test billing portal | Actual Stripe sandbox integration needs configuration and testing |
| 0.29 | Fiscal profile + draft snapshot, review and JSON export | Not a fiscal invoice, no tax calculation or SdI transmission |
| 0.30 | Appointment records, availability and public request review | Manual confirmation, test guest data; no automated messages |
| 0.31 | Staff profiles and non-overlapping availability | Profiles are schedules, not staff logins or shift management |
| 0.32 | CRM with contact creation/edit/archive | No outreach, retention deletion or personal-data export |
| 0.33 | Product SKU, price, description, active status, stock movements and opt-in catalogue | No selling, cart, payment, variants, shipping or orders |

## 1. Backup and install database upgrade

1. Save a backup/checkpoint of the existing Supabase test project and Git repository. The upgrade requires the V0.11 access foundation and V0.12–V0.22 builder migration. If you have not installed those, first follow the previous V0.22 instructions and verify that version. Do not rerun earlier scripts over this upgrade.
2. In your existing Supabase project, SQL Editor → New query, open and execute **SitoVela-v0.33-Upgrade-From-v0.22.sql** in full. Alternatively use the identical migration in supabase/migrations/20261221_023_033_business_operations.sql. It is one additive transaction. It creates 15 private tables in sitovela_private, replaces the builder document validator to accept Forge/Pulse, adds scoped RPCs and downgrade guard. Old data is not deleted. The public schema table count will not necessarily change.
3. Separately run **SitoVela-v0.33-Verify-Upgrade.sql**. Expect 15 table rows, rls_enabled=true and all app-role access flags=false; 12 RPC rows, prosecdef=true, with privileges matching below; final row two true flags.
   - Authenticated only: starter, operations read/write, billing prepare/customer, founder ops read/change (7).
   - Anonymous and authenticated only: resolve_domain, public_tools (2).
   - Service role only: billing_link, billing_apply, public_booking_request (3).
4. If any SQL error occurs, stop and send the first error, not any key or real data. Do not run random grants or disable RLS. Check earlier verifier if schema prerequisites are missing.

## 2. Upload source

Extract the complete ZIP into your existing GitHub repository working folder using GitHub Desktop (recommended); keep the .git directory and private local .env files. Overwrite existing source files. The archive is rooted directly at package.json, package-lock.json, src/, public/, supabase/, docs/, tests/. Do not upload a parent folder or build directories; never create src/src. Root package.json version must be 0.0.33. No need to upload node_modules. Commit then push to main; Vercel will build with Node 24.x, npm ci and npm run build. A Node version warning about another dashboard selection is not itself a build failure. If loading over V0.22, old source is included; ensure there are no stale duplicate nested files.

If your repository is still exactly V0.22, the separate update-only ZIP is an equivalent alternative containing only changed/new paths (no deletions). Prefer it when uploading through GitHub’s web interface, which limits uploads to 100 files at a time. Extract into the existing repository root, keep all unchanged files, review changed paths and commit. Choose **either** the full ZIP or the update ZIP, not both. See https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository .

## 3. Vercel environment variables

Keep your existing Supabase URL, publishable key, server-only service role key, and existing confirmed Auth settings. Do not ever set the service role or Stripe secret in NEXT_PUBLIC_* or source code. No new Supabase project is needed. The existing email system remains unchanged. In Vercel Settings → Environment Variables, select the intended protected environment. Keep real customer signup and use closed; noindex is not a security control. If not protected, keep the live/test flags off until you can restrict access.

| Name | Value / action |
|---|---|
| AUTH_ALLOWED_ORIGIN | https://sitovela.vercel.app (no trailing slash) |
| AUTH_PRIVACY_URL | https://sitovela.vercel.app/it/privacy (after verifying notice renders, contact is genuine, and you review it) |
| AUTH_EMAIL_CONFIRMATION_READY | true only when Confirm email and both OTP templates delivery tested |
| LEGAL_CONTACT_EMAIL | Your own genuine monitored contact email, not a fictional value |
| LEGAL_TEST_NOTICE_REVIEWED | true only once the controlled-test notice and actual providers/contact are reviewed |
| AUTH_MODE | live only for controlled Auth testing |
| WORKSPACE_MODE | live when V0.10–11 installed |
| ADMIN_MODE | live if V0.12 founder bootstrap and MFA have been completed |
| BUILDER_MODE | live after V0.22 installed |
| PUBLISH_MODE | live only for deliberate preview publishing; published snapshots accessible via public RPC |
| MEDIA_MODE | live if private bucket and service key configured |
| OPERATIONS_MODE | live after migration and verifier; enables workspace operations |
| CUSTOM_DOMAIN_ROUTING | demo (leave disabled until a real verified custom domain) |
| BILLING_MODE | demo (leave off until Stripe test setup below) |
| PUBLIC_BOOKING_MODE | demo (leave off until a controlled fictional booking test) |

Redeploy whenever variables change. If registration uses the old privacy URL, change only that URL after new deployment shows the notice. All flags default safely to demo. Leave SITE_ORIGIN optional; if set for this preview use canonical origin. Do not change Supabase Site URL/redirects just for this release if email delivery works. Do not purchase a domain for this stage. Existing /it and /en routes continue to work.

## 4. Test in this order

- Open /it/privacy, /en/privacy, /it/cookies, /en/terms. Confirm notice contact, links, test status. Sign in, verify authenticator from Account. Open Workspace and choose a new Forge or Pulse test project; verify initialized draft and editor, preview then publish deliberately. Use fictitious content only.
- Workspace → Business operations. Choose Managed projects and create request for a test site. Founder → Super administration → Founder operations, /it/admin/operations or /en/admin/operations. With verified MFA, move requested → accepted → in progress → review → complete. No payments or legal commitments.
- Founder may assign a fictional workspace a development plan via existing admin (not Stripe); Essential allows CRM/managed/domains, Professional adds booking/staff, Business adds product/catalogue. Owner or business admin must verify authenticator for every mutation. Billing/fiscal reads and writes require owner + MFA. Other roles cannot use this screen.
- Contacts: create fictional contact, edit and archive it. Staff: create fictional staff profile. Bookings: create future time slot(s), confirm one booking using a contact, test cancellation and duplicate prevention. UI displays Europe/Rome; input uses browser/device timezone. Public booking mode is optional: set PUBLIC_BOOKING_MODE=test on a controlled test deployment with server service key, explicitly enable booking link for a published test site, use only a fictional name and test email, then accept or decline request in the workspace. No appointment is created until accepted. No messages sent.
- Business plan: add SKU/name/description/price, adjust inventory with reason, test refusal of negative stock. Enable catalogue on a particular published site. It shows price and availability, never exact stock or private SKU. No shopping cart or order submission.
- Fiscal: fill only fictional business data, create amount/reference draft; mark reviewed, export JSON clearly marked non-fiscal. Profile changes do not change saved draft snapshot. No tax computation, e-invoice XML or transmission.
- Open a second fictional account and test that it cannot see another workspace's records. Try another plan and MFA-disabled session. Use only a separate controlled test project. Do not downgrade a workspace that has active products/future enabled booking slots; deactivate them first.

## 5. Optional Stripe test sandbox (not required now)

1. Create a Stripe sandbox/test environment. Use the test secret key (sk_test_...), never a live key. Configure a webhook in this same sandbox pointing to https://sitovela.vercel.app/api/stripe-test-webhook. Subscribe to checkout.session.completed, checkout.session.expired, customer.subscription.created, customer.subscription.updated and customer.subscription.deleted. Set the endpoint signing secret (whsec_...) in Vercel. Use the standard snapshot event payloads, not thin event payloads.
2. Configure sandbox Customer Portal to permit cancellation/payment-method update and invoice history where appropriate; **disable switching plans, quantities and pricing**. The app creates subscription prices from the approved original price catalogue and checks subscription price, currency and period in the webhook. Changing prices externally is unsupported.
3. Set BILLING_MODE=test, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET. SUPABASE_SERVICE_ROLE_KEY is required. Redeploy. In a protected test workspace, owner verifies MFA then opens Test billing; select plan and monthly/annual. The app uses €19/€39/€69 monthly and €190/€390/€690 yearly. Follow Stripe's test payment documentation; do not enter a real payment card.
4. Confirm status only after verified webhook, open portal, cancel in sandbox and verify state. Check delivery logs for errors; repeat webhook test. Stripe events are deduplicated; signed events reload current subscription state. No automatic change to the actual development plan or real subscription entitlements. Incomplete/abandoned checkout with no session should be retried using the same selection; do not manually delete ledger rows to force another checkout. If stuck, inspect sandbox and DB request in private and resolve carefully. The integration was locally tested for signature/price validation and state transitions, not connected to a real Stripe account.

Official references: https://docs.stripe.com/testing ; https://docs.stripe.com/billing/subscriptions/build-subscriptions ; https://docs.stripe.com/webhooks/signature ; https://support.stripe.com/questions/billing-customer-portal

## 6. Optional custom domain later

Do not change the canonical Auth origin to a random customer hostname. Customer creates domain claim on own website in operations. Verify site ownership, exact hostname, TXT record _sitovela.<hostname> equals displayed claim and Vercel domain ownership. Attach domain in Vercel project Settings → Domains, configure DNS using recommendations displayed for this specific domain, wait for valid HTTPS/certificate; no automatic provisioning. On verified published site only, run the supplied optional operator script with exact copied ID, hostname, claim. Then set CUSTOM_DOMAIN_ROUTING=live, redeploy and test root plus navigation in both languages. Canonical /s/... links remain available and public tools link to canonical host. No per-customer authentication or checkout on custom domain; keep app authentication at canonical origin. Verify unknown/unapproved hosts return 404. Vercel preview hostnames different from canonical may also be refused while this flag is live. A disabled claim requires operator review for re-claim; no self-service release/transfer yet. See https://vercel.com/docs/domains/working-with-domains/add-a-domain and https://vercel.com/docs/domains/set-up-custom-domain .

## 7. Pause and production blockers

Set OPERATIONS_MODE=demo, BILLING_MODE=demo, PUBLIC_BOOKING_MODE=demo, CUSTOM_DOMAIN_ROUTING=demo and redeploy to stop app integrations. This does not revoke database permissions on RPCs; disable public site tools and unpublish as necessary, revoke public/tools grants only under operator review. Expired/cancelled Stripe event retries require a planned reconciliation if billing is turned off. Keep tables and audit history. Restore only from a tested backup, never delete private schema to roll back.

This is not a compliance determination. Before real customer data: reviewed privacy/legal agreements (controller/processor roles, providers, retention, rights and rules), fiscal accountant/appropriate invoicing provider, commercial terms, production payment/entitlement system, rate limits and abuse prevention, deletion/export, security and backup recovery reviews, and hosted testing. Current staff/booking, inventory and CRM limits are deliberate preview caps, not commercial promises: 30 staff, 1,000 slots, 1,500 appointments, 500 contacts, 100 products, 10,000 stock events, 500 public requests with 20/hour per workspace, 200 fiscal drafts and 5 domain claims. Records can be archived/disabled but comprehensive retention/deletion does not yet exist. Provider contracts, DNS attachment, live database and real Stripe account were not changed or tested. No actual legal or fiscal advice is supplied. Continue with V0.34 shopping cart and checkout only after this checkpoint works.
