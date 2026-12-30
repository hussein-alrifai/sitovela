# SitoVela V0.62–V0.75 — Commercial sandbox foundation

**Requires V0.61. This is not a commercial launch.** Keep Stripe test keys and all existing data. The existing V0.60 validation catalogue remains schema-versioned at V0.60; app health is now V0.75. Hosted evidence must be recorded against the new Vercel deployment identity.

## 1. Install in this order

1. Back up the current repository and Supabase project using your existing backup workflow. Keep the existing user accounts, website snapshots, storage bucket, and billing data. Run only the additive `SitoVela-v0.75-Upgrade-From-v0.61.sql` in the same SitoVela Supabase project's SQL Editor. Do not rerun earlier migrations, reset the database or drop any tables. The migration is transactional and introduces three private tables and scoped RPCs. Existing plans do not change automatically during installation.
2. Execute `SitoVela-v0.75-Verify-Upgrade.sql`. Expect `private_tables`, `service_only_webhook`, `scoped_rpcs`, `public_alias_resolver`, `prior_plan_guards`, and `all_checks_passed` all true. If any value is false or SQL errors, stop before deploying. Record the verifier output only, not keys or credentials.
3. Extract the update ZIP into a temporary directory, overlay the files at the root of your V0.61 Git repository, then commit and push. The patch has no deletions. The full ZIP is an alternative, not a second update. Never upload the enclosing folder or ZIP as source. Retain all unchanged files.
4. Check Vercel environment configuration. Keep existing values; no secret values need to be rotated for this release. `BILLING_MODE=test`, `OPERATIONS_MODE=live`, `STRIPE_SECRET_KEY=sk_test_…`, `STRIPE_WEBHOOK_SECRET=whsec_…`, existing `SUPABASE_SERVICE_ROLE_KEY` on server only. Add `BILLING_ENTITLEMENTS_MODE=demo` initially. Keep `CONNECT_MODE=demo` if not testing Connect. No live Stripe keys. Keep controlled access and noindex in place; noindex alone is not protection.
5. Redeploy. Open https://sitovela.vercel.app/api/health and verify version `0.75` and `commercialLaunch: false`. Confirm customer login, Beepure's current plan and publication remain intact. Do not change working SMTP or auth setup. The previous webhook URL and five snapshot event subscriptions stay unchanged.

## 2. Deliberate sandbox entitlement test

Only use a fictional test workspace and a Stripe sandbox. The application cannot charge real funds, and its API deliberately rejects live keys. When you want to test the automation, set `BILLING_ENTITLEMENTS_MODE=test` in the protected deployment and redeploy. The mode alone does not enroll any workspace.

As founder, sign in with MFA → `/en/admin/operations` (or `/it/admin/operations`) → Sandbox subscription oversight. Verify the simulated monthly-equivalent figure is labelled test, not revenue. Locate the exact test workspace, check its existing plan and click **Enroll test workspace**. Your current manually assigned plan becomes the recovery baseline; e.g., Beepure's Professional stays the baseline. This is deliberate founder-controlled sandbox enrolment, not production signup automation. No historic payment automatically activates just by enrolling. Use a new verified event or a new checkout to test it. If an earlier active subscription exists, cancel it through its sandbox customer portal and wait for its signed cancellation before starting another checkout; don't delete ledger records. Use a dedicated test workspace rather than a real business with live customer information.

As customer owner + MFA → Business operations → Test billing. For a Professional baseline, try Business monthly (€69 test). Choose an official Stripe test card, no real card details. Return to Test billing and refresh. Stripe must actually deliver signed events to `/api/stripe-test-webhook`. The checkout return itself grants nothing. Confirm provider `active`, automation `active`, effective plan Business. Refresh workspace/dashboard to see new features; the old workspace header may have stale server-rendered plan until refresh. Open history; verify repeat delivery does not duplicate entries. Test Stripe sandbox renewal or cancellation. The current observed period end and scheduled cancellation appear where the provider supplies them. A `past_due` event retains an already activated plan while Stripe retries; an initial failed/trialing payment does not newly grant a paid plan. `cancelled`, `unpaid`, or `paused` attempts to restore the baseline. If resource guards block restoration, provider state is still recorded and automation is labelled **blocked**. Existing data is not deleted or forcibly unpublished. Resolve incompatible resources deliberately in the test account; founder → operations → Retry baseline restoration. If a separate manual plan change conflicts, review instead of overwriting it. Do not force SQL updates or delete resources just to produce a pass.

Plan changes use cancel/re-subscribe in sandbox, not an in-place proration/upgrade feature. Portal plan switching remains disabled. Stripe configuration controls retries; there is no independent timed grace scheduler or automatic commercial suspension. Existing paid entitlement conflicts are surfaced, not silently revoked. Setting the entitlement mode back to demo pauses future automatic changes; it does not revert past plan assignments or cancel Stripe subscriptions. Reconcile already changed test plans deliberately using the founder's existing guarded plan change and the sandbox portal. Stripe cancellation is a separate action. A test ledger is not evidence of actual revenue.

## 3. Short link for Beepure

Customer owner + MFA → Business operations → Domains → Short website address. Select the intended published site and reserve `beepure` if available. The alias is permanent on this release; choose deliberately. Open `https://sitovela.vercel.app/s/beepure` in an incognito browser. In V0.75 it redirects (307) to the UUID-based published home. V0.76 supersedes this behavior: see [Readable URLs hotfix](READABLE_URLS_HOTFIX.md) for persistent aliases. Existing URLs, images and tools are unchanged. Alias is unique and reserved even when unpublished, and returns 404 if the site has no published snapshot. Cross-tenant alias editing is denied. Custom-domain routing and wildcard subdomains are still separate future infrastructure work. No domain purchase is required for this step.

## 4. Editor and customer experience

- Workspace: new onboarding steps; choose one of the original 8 templates, then Original, Minimal, Showcase or Services layout. These are three new structural variants per template (24 combinations), not 24 individually produced visual designs. Create a fresh fictional site to test each; existing published snapshots remain unchanged.
- Editor: select a section and duplicate it, verify fields and media references copy with a new section ID, save the draft, confirm existing publication remains unchanged until Publish. 18-section limit still applies.
- Pages tab: draft metadata title/description preview. Growth → SEO existing metadata overrides continue to work. All development sites remain noindex.
- Commerce & growth → Support: filter tickets by status or search subject; create a ticket, founder replies, customer filters and replies. The underlying existing ticket permissions remain unchanged.
- Commerce & growth → Notifications: unread count is for the fetched list; use unread-only filter and mark a notification read. These are shared workspace notifications, not email or push delivery.
- Onboarding: workspace creation and project existence are derived from actual workspace data; publishing/settings remain action links, not unverified completion marks.

## 5. Release validation checklist

- SQL verifier all true; previous V0.60 verifier remains valid.
- Login and password reset with/without MFA. Existing Professional Beepure remains published.
- Founder AAL1 and non-founder enrollment denied. Cross-tenant billing read denied. Unenrolled workspace unaffected by webhook. No live key accepted.
- New test checkout, signature verification, portal cancel, successful renewal, duplicate and outdated events, blocked downgrade and manual review.
- Alias unique; publish/unpublish and existing UUID URLs; test guest/mobile.
- UI manual tests for starter variants, metadata, duplication, tickets, inbox and onboarding in both languages.
- Review all existing 41 QA scenarios and record separate new billing/alias evidence under this deployment. The prior catalogue release label remains `0.60` to preserve database compatibility; DEP01 should expect app health `0.75` for this build. Don't mark hosted tests passing based on local runs.

## 6. What remains before real payments

This version implements a controlled test workflow, not a production entitlement service. Still required: full in-place plan changes/proration and payment reconciliation, real paid entitlement and suspension policy with billing/retention safeguards, production-grade operational monitoring and provider failure recovery, domain/subdomain routing, Resend production configuration, commercial terms/privacy, accountant-reviewed Italian invoicing and tax workflow, backups and independent security/accessibility review, real hosted tests and explicit launch authorization. Do not add a live key or expose public commercial signups simply because a sandbox test is green.
