# SitoVela V0.44 — upgrade and controlled testing

**Release 21 December 2026 · Development preview**  
Current deployment: https://sitovela.vercel.app. You do not need to buy a domain yet.

## Release contents

| Milestone | Implemented | Boundary |
|---|---|---|
| 0.34 | Public catalogue cart, server-calculated quote, test checkout, idempotent order request | No card fields, real payment, address, tax or delivery-charge calculation |
| 0.35 | Workspace owner Stripe Connect sandbox account reservation, hosted onboarding, refresh status | Optional test keys and provider configuration required; no production payouts, connected merchant charges or automatic approvals |
| 0.36 | Order confirmation, stock ledger, cancellation, test shipping reference, completion and refund recording | No carrier integration or actual refunds; Business plan |
| 0.37 | Per-site bilingual restaurant menu, categories, prices, manually supplied allergen text, PNG QR | Opt-in; verify menu information manually; no restaurant POS |
| 0.38 | Bilingual blog articles, draft/publish/archive, published listing and article routes | Professional/Business; plain-text content; editing returns an article to draft; no attachments or scheduling |
| 0.39 | Opt-in daily aggregate page-view counts and 30-day reports | Approximate repeatable views; no unique visitors, conversions, attribution, or verified traffic; 10,000/site/day cap |
| 0.40 | Editable per-page title and description metadata | Preview noindex remains; no indexing guarantee or search-console integration |
| 0.41 | Site-specific percentage coupons, expiry, usage cap, disable | Business; no email campaigns, paid advertising or automation |
| 0.42 | Shared workspace notifications for test orders and support replies | In-app only; no email, SMS or push |
| 0.43 | Customer support ticket conversations, founder support desk and help FAQs | Manual support; operator role and MFA for founder; no SLA or automated escalation |
| 0.44 | Storage, products, order counts, publication status and domain-association state | Database-recorded, not DNS/SSL, uptime, actual file-provider billing or automated monitoring |

All previous builder, customer, founder, plan and operation modules remain in place. The original prices and brand are unchanged. Commercial launch remains disabled.

## 1. Upgrade the existing Supabase project

Back up your existing database and Git repository. This upgrade assumes the V0.33 migration and verified access, builder, and operations foundation are already installed. Use **the same Supabase project**; do not create another project or rerun earlier migrations.

1. Open Supabase → SQL Editor → New query.
2. Run the entire `SitoVela-v0.44-Upgrade-From-v0.33.sql` once. It is the same SQL as `supabase/migrations/20261221_034_044_commerce_growth.sql` in the archive.
3. In a separate new query run the entire `SitoVela-v0.44-Verify-Upgrade.sql` (same as `supabase/verify-v0.44.sql`).

Expected **one row**:

| private_tables | scoped_rpcs | private_tables_locked | functions_scoped | order_guard | previous_plan_guard | unique_booking_guard | all_checks_passed |
|---:|---:|---|---|---|---|---|---|
| 12 | 10 | true | true | true | true | true | true |

Do not continue if a count or boolean differs. Send the full result or error. The 12 new tables are in the private schema, so the public schema table count can stay unchanged. No new Storage bucket. No new SMTP template. No credentials in SQL.

The migration is additive and has been rerun with existing test records in a local PostgreSQL-compatible test database. It locks/revokes direct app access to new private tables and grants narrow RPC permissions. Existing operations and plan restrictions remain. The extra downgrade guard prevents stranding unresolved test orders.

## 2. Update GitHub / Vercel

Use **either** the smaller update archive if your repository matches V0.33, or the full cumulative archive otherwise. Do not upload a ZIP to GitHub. Extract it locally. Keep `.git`, your existing private environment and any version-specific user modifications. Copy the extracted contents to the repository root (the folder already containing package.json). Overwrite updated files and merge folders. There must be no second nested src folder. The ZIP root contains package.json, package-lock.json, src/, public/ (full ZIP), supabase/, docs/, etc. Commit all changed files, including the lockfile. If using the patch, it includes only added/changed files; no deletions required.

From a terminal, optionally run `npm ci` and `npm run check`. On Vercel inspect Build output and ensure the package is `sitovela@0.0.44`. At https://sitovela.vercel.app/api/health expect version "0.44" and commercialLaunch false.

## 3. Environment variables

Keep your existing settings. In Vercel → Project → Settings → Environment Variables, check these **existing** values (do not duplicate or expose secrets):

- AUTH_MODE=live; AUTH_ALLOWED_ORIGIN=https://sitovela.vercel.app (no trailing slash); AUTH_EMAIL_CONFIRMATION_READY=true only if the existing verification and recovery email setup works; AUTH_PRIVACY_URL remains your reviewed test notice.
- WORKSPACE_MODE=live, ADMIN_MODE=live, BUILDER_MODE=live, PUBLISH_MODE=live, OPERATIONS_MODE=live.
- SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY remain unchanged. SUPABASE_SERVICE_ROLE_KEY is an existing **server-only** variable required for public test checkout, analytics and Connect account binding. Never rename it NEXT_PUBLIC_*.
- Keep existing media, lead, booking and billing variables unchanged. Do **not** enable live payments or custom-domain routing just for this release.

New flags, off by default. Turn on only in a controlled development deployment and with test data.

| Name | Suggested value for testing |
|---|---|
| GROWTH_MODE | live |
| PUBLIC_CHECKOUT_MODE | test |
| ANALYTICS_MODE | aggregate |
| CONNECT_MODE | demo (leave off initially) |

Save and redeploy after editing the variables. If testing only the private workspace, leave PUBLIC_CHECKOUT_MODE and ANALYTICS_MODE as demo. Individual public menu, blog, checkout and analytics settings are also OFF per site by default. Public output is intentionally readable once a site is published; noindex is not a security boundary. Do not enter real customer information.

### Optional: Stripe merchant sandbox (V0.35)

Do not configure this just because the release has a Connect screen. If you have not created a Stripe account, leave CONNECT_MODE=demo. The rest of the features work without Stripe.

When ready, enable Connect in your Stripe **test** environment, configure the platform's Connect setup and obtain a test secret that begins sk_test_. Set CONNECT_MODE=test and STRIPE_CONNECT_TEST_KEY to that test secret, server-only, then redeploy. Keep it separate from the existing platform subscription settings. Use a Business workspace owner account, verify the authenticator, open Commerce & growth → Merchant onboarding and launch hosted onboarding with fictitious sandbox data. Return to the app and refresh provider status. If the hosted link expires, click Open sandbox onboarding again for a new single-use link. Never enter real identity documents during this development test. Provider flags are observations, not commercial approval. Account creation depends on the platform's supported test configuration and cannot be verified locally. No merchant checkout or payout is performed. The provider's actual onboarding response, return and refresh have not been tested with your Stripe account.

References: https://docs.stripe.com/api/accounts/create ; https://docs.stripe.com/api/account_links/create ; https://docs.stripe.com/connect/hosted-onboarding

## 4. Test the customer side

1. Sign in, verify the authenticator in Account, then Customer workspace. Use a Business-plan test workspace to see every module; the founder may change the development plan through Administration. Do not create a real subscription.
2. Create or select a fictional website and publish a saved draft using the existing editor. Open its published link. A published site must include the language for the public page.
3. Business operations → Products & stock: create a fictional product, e.g. DEMO-01, price EUR 10.00, stock 8; enable its public catalogue for that site.
4. Customer workspace → Commerce & growth → Orders & checkout: enable the site checkout. Open the public catalogue preview. Set quantity 2, calculate total, confirm the test-only checkbox, submit with a fictional alias. You should see a test order reference. No funds move. The quantity is not reserved on request; accepting the order validates availability and deducts stock. Rejecting is stock-neutral. Confirmed cancellation restores stock; shipped/completed refund can restore returned items once if requested. A shipping reference is manual and fictional. Do not use a real tracking number.
5. Promotions: create a 10% coupon DEMO10 with an expiry and usage limit. A new EUR 20.00 test order with the coupon should quote EUR 18.00. Expired/disabled/over-limit codes fail rather than applying a silent discount.
6. Restaurant menu: add IT dishes/categories/prices, manually verified allergen text; add English counterparts separately when the site supports English. Enable the menu, view the published page, download the language-specific QR PNG and scan it on your phone. The QR encodes the existing canonical Vercel origin.
7. Blog: create a fictional article. Enable the site's blog, publish the article, check its index and detail page. Edit it and confirm the revised article is a draft until republished.
8. Analytics: enable the site, open its canonical published URL and refresh the report after opening a page. Report counts are deliberately approximate and aggregated, not unique visitors. Old daily rows are trimmed on subsequent counted visits, not by a scheduled deletion job. No app-generated analytics cookie or visitor ID. Hosting/provider access logs are separate.
9. SEO: save a title/description for an existing page slug and language. Open the published page and inspect browser title/source. The existing published page and noindex must remain. Metadata updates are separate from draft publication; do not rely on this as an indexing tool.
10. Notifications: new test orders and founder support replies appear as shared workspace events. Mark one read. No outgoing email.
11. Support: open a fictional ticket, go to Administration → Support desk as an MFA-verified founder, respond and change its status. Return to customer workspace for the reply. Never include secret keys, real personal data or card details.
12. Usage & domains: review stored image bytes vs plan allocation, products, order count, publication status, and saved domain association. It does not verify actual DNS, SSL, uptime or provider usage. Leave custom domains pending until you purchase and attach your own domain.

## 5. Rollback and limits

Disable the new flags and redeploy the previous V0.33 commit if necessary. Do not drop the new schema or roll back SQL destructively; the previous code ignores the additive objects. Back up or audit the data before any production change. Test orders are capped at 20 submissions/hour and 500 total per workspace, dashboard notifications at 1000 retained records, and articles at 80; the rate cap is workspace-wide, not a production anti-abuse service.

Next roadmap: V0.45 legal documents and consent, V0.46 export and deletion, V0.47–V0.49 security/performance/accessibility/backup verification, V0.50 private beta, V0.51 pilot fixes, V0.52 commercial release candidate. Do not treat the sandbox as production-ready. Commercial operations, real payments, legal review and production anti-abuse work remain outstanding.
