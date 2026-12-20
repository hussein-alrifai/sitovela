# V0.06 — Pricing and service configurator

The approved Founder’s Business and Product Plan (specification 1.0, 11 December 2026) is the source of the prices, cadence, included features and resource limits.

## Subscription catalog (EUR, planned)

| Plan | Monthly | Annual (ten monthly fees) | Self-service setup | Managed setup |
|---|---:|---:|---:|---:|
| Essential | €19 | €190 | €0 | €149 |
| Professional | €39 | €390 | €0 | €299 |
| Business | €69 | €690 | €0 | €499 |

One website per subscription. Pages 5/15/30, published languages 1/2/5, storage 500 MB/2 GB/5 GB, team 1/3/5. Professional and Business include planned booking, staff, reminders, blog and CRM; Business adds commerce, inventory, discounts and up to 100 products. Basic vs advanced SEO/analytics and standard vs priority support are shown in the comparison. The platform interface remains bilingual independently of the website languages.

## Optional services

| Service | Starting price | Cadence |
|---|---:|---|
| Extra page | €39 | One time, per page |
| Logo design | €79 | One time |
| Migration | €99 | One time |
| Language setup | €59 | One time, per language |
| Google Business setup | €79 | One time |
| Photography | €149 | One time |
| Advanced SEO setup | €149 | One time |
| Redesign | €199 | One time |
| Storage (5 GB) | €5 | Monthly per unit |
| Extra team member | €5 | Monthly per unit |
| Email configuration | €29 | One time |
| Assisted editing (30 min) | €25 | One time per block |
| Content management | €49 | Monthly |
| Custom development | Quotation | Unknown, excluded from priced totals |

These values are starting estimates for separately scoped work, not binding service prices. A language setup service does not include translation. A domain connection is included in plans, but the domain registration/renewal is separate. Taxes, payment processing, third-party subscriptions, domain costs, travel and unquoted work are excluded. The initial proposed founding-customer promotion is not active and is not included in this preview.

## Deliberate calculation rules

- All money is integer EUR cents. Monthly base is the catalog monthly price, annual base is its ten-month annual price; no monthly-equivalent rounding or proration.
- Self-service setup is zero; managed setup is the plan-specific one-time price. Under the planned process managed setup is paid before work begins and recurring charges start at publication.
- Monthly extras remain monthly (even with annual base billing); this is a conservative planning assumption, not a finalized billing policy. No annual discount on extras is assumed.
- Annual charge = annual base for annual selection, otherwise zero. Monthly charge = monthly base (if monthly) + priced monthly extras. One-time charge = setup + priced one-time extras.
- First 12 months = annual charge + 12 × monthly charge + one-time charge. Subsequent 12 months = annual charge + 12 × monthly charge. Assumes a full year after publication with unchanged plans, extras and prices.
- The custom-development selection adds an explicitly unpriced line, never a €0 quote.
- Extra-page creation and language setup are scoped labour within the plan's existing website entitlement. The estimator reserves one base page/language, caps paid work at pages/languages minus one, and clamps quantities when the plan changes. For more pages or translated versions, use a larger plan or a future explicit entitlement extension. Paid storage and team extras extend the displayed allowance only.
- Quantity caps of 10 storage/team additions/assisted-editing blocks, one unit for single-scope services and plan-based page/language limits are preview guardrails, not final product quotas. Bigger work requires quotation.
- Example: annual Professional managed, 2 extra pages, 1 language setup, 2 storage blocks, 1 team member, monthly content management, and custom work: €390/year base + €64/month extras + €436 one-time = €1,594 first 12 months. Custom work/taxes/external fees are excluded.

## Navigation and sharing

/it/pricing or /en/pricing. Header/footer pricing links open the dedicated page; the old homepage #pricing section remains. Plan cards and industry/service calls-to-action preselect relevant options. Example: /en/pricing?plan=professional&billing=annual&creation=managed#configure.

State derives from the URL (`plan`, `billing`, `creation`, `x-<extra-id>` counts). Modification uses replaceState and preserves unrelated query parameters and fragments. Locale switching keeps query and fragment. The copy button generates a new estimate link with only recognized selections, no marketing query or personal information. Shared estimates are not saved to a database. Reset restores Essential/monthly/self-service with no extras while retaining unrelated query keys. Malformed query values are ignored or clamped. No-JavaScript browsers can view the default plan pricing and comparison; interactive estimates require JavaScript. Production clipboard availability requires browser support and a secure context; on failure the address can be copied manually.

## Future integrations

No Supabase, Stripe, Resend, payment token, account, lead submission, actual quotation, digital invoice, discount campaign or publishing is included. In V0.08, an estimate may populate a quotation request only after the user deliberately submits it. Before real billing in V0.27, revalidate all quantities, price IDs, tax and scoped quote conditions server-side. The client estimate is neither a contract nor an entitlement or billing authorization. Keep private preview/noindex and obtain brand/accounting/legal clearance before selling.

## V0.07 template hand-off

A demonstration can open Pricing with `template={validated-id}&plan={recommended-plan}#configure`. The selection appears in the configuration and summary; the ID survives other estimate changes, language switching and share links. The user can choose another plan; choosing a lower tier shows a non-blocking recommendation warning. Reset clears the template. The template ID never changes price calculations or creates an entitlement.

## V0.08 quote request

The enquiry link passes the validated estimate config (not an amount or personal details) to Contact. The visitor can omit it. In live mode the server recalculates and stores a catalog-versioned snapshot from the current pricing configuration. This is a request for review, not a binding quotation or order.
