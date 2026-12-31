# V1.03 — Navigation and growth verification hotfix
- Normal route changes reset scroll position after client navigation; initial, hash, query-only and history navigation preserve their intended behavior.
- Fix growth integration test to use the private UUID for management APIs and the readable alias for public navigation and QR.
- No database or environment changes.

# V1.02 — Automatic public addresses
- Assign readable unique addresses on creation and backfill missing addresses without changing existing aliases.
- Owner with MFA can customize the address; former aliases remain reserved to the same project and redirect when published.
- Editor publication, website navigation, growth links, enquiries, menu QR codes and legacy UUID navigation use the current public alias. Internal IDs remain unchanged.
- Additive migration and verification; no new environment variables.

# V1.01 — SitoConTe rebrand and domain transition
- Public identity, paired-conversation logo, favicon, bilingual slogan, metadata, legal test notices, new enrollment MFA issuer, notification and OTP templates refreshed.
- Explicit canonical transition from sitovela.vercel.app and www.sitoconte.com navigations after origin configuration; preserve paths and aliases. API and unsafe methods are not redirected.
- Existing Supabase/RPC/Storage identifiers, accounts, MFA enrollment, workspace/site IDs, provider object IDs and old export format identifiers remain compatible. No schema change.
- Real payments remain disabled; SMTP/provider setup, hosted verification and independent launch review are pending.

# V0.97–V1.00 — Complete controlled validation release candidate

- V0.97: shared workspace inbox search, event type and unread filters; optional founder-initiated fixed-inbox email test (off by default).
- V0.98: bilingual founder launch centre with current-build evidence, provider configuration shape, database guards and explicit unresolved launch blockers.
- V0.99: duplicate-evidence and open-privacy guards; stale evidence cannot display readiness; date fallback and founder-MFA same-origin access tests.
- V1.00: cumulative release from V0.91 including prior contacts/CI hotfixes, current app version and consolidated testing guide. No new SQL migrations or required environment values. Commercial launch remains locked; no live billing or customer email automation.

# V0.92–V0.96 — Customer and founder experience

- V0.92: workspace-scoped links, selected workspace retention, actionable entitlement-aware dashboard.
- V0.93: section and media search, focus preview, publication checklist.
- V0.94: test order filters, scoped summaries and privacy-minimised JSON export.
- V0.95: account verification checklist, list prices and subscription/support shortcuts.
- V0.96: founder work queue, task filtering and safer failure/invalid-date rendering.
- Includes V0.91 routing, Contacts timestamp and CI hotfixes. No database or production payment changes.

# V0.91 — Workspace navigation recovery

- Recover unscoped operations and growth routes; retain workspace and module in localized links.
- Reject foreign or duplicated workspace IDs; no SQL or environment changes.

# Changelog

## V0.77–V0.90 — 31 December 2026

- V0.77–0.78: dashboard metrics, search, workspace links, guided website creation.
- V0.79–0.80: bounded session undo/redo, page copying/order, section groups, layout presets and item ordering.
- V0.81–0.82: published Open Graph/social metadata, draft sharing preview and filtered daily aggregate analytics with JSON export.
- V0.83–0.84: unpublished-safe, opt-in and test-only enquiry form, private inbox and guarded lead conversion; CRM filters.
- V0.85–0.86: booking service/staff and request filters, available slot checks, product/SKU and stock filters.
- V0.87–0.90: plan comparison/resume, test session/subscription consistency checks, sandbox replay guard, founder test ledger metrics and filters. No real payments.

## V0.76 — 31 December 2026

- Short website addresses now use an internal rewrite rather than a redirect.
- All published navigation, public tools and menu QR links preserve the readable address. UUID URLs still work.
- Existing alias records, publication guards and actual media/API tenant identifiers are unchanged. No database or environment changes.

## V0.62–V0.75 — 30 December 2026

- V0.62–V0.65: founder-enrolled sandbox entitlement activation, period observation, guarded plan changes, provider retry grace, terminal baseline restoration and conflict review. No in-place proration or commercial payment.
- V0.66–V0.67: owner billing history and founder sandbox oversight; estimated monthly equivalent is not actual revenue.
- V0.68: permanent unique published-only short entry URL redirect.
- V0.69–V0.74: metadata preview, section duplication, three starter layout variants per existing template, support filters, unread notification view and onboarding links.
- V0.75: cumulative regression checks, migration verifier and controlled deployment guide. Hosted acceptance remains pending.

## V0.61 — 30 December 2026

- Password recovery now verifies the enrolled TOTP authenticator on the temporary recovery session, checks AAL2, and only then updates the password. Email-only recovery remains supported.
- Bilingual feedback distinguishes authenticator failures from an invalid recovery code and explains the need for a fresh email OTP.
- No database or environment changes; V0.60 QA schema is retained. The mock provider now denies password changes at AAL1 when a verified factor is enrolled.

## V0.53–V0.60 — 21 December 2026

- V0.53: redacted configuration diagnostics, separating settings from observed provider health.
- V0.54: optional registration and public test action pauses; not provider-side revocations.
- V0.55: strict bounded JSON, neutral provider/rate-limit results, QA incident reference.
- V0.56: additive private QA catalogue/evidence tables, two founder/AAL2 RPCs, scoped grants, idempotency, stale-retest guard and deployment identity.
- V0.57: bilingual 41-case checklist, append-only retests, separate hosted and local outcomes.
- V0.58: founder validation centre with latest results, history, archive exports, and manual external-review readiness.
- V0.59: bounded 53-request read-only HTTP checks and automated runner tests.
- V0.60: cumulative tests, installation/verifier and operational validation handbook. No domain/SMTP/service change or commercial authorization; hosted tests outstanding.


## V0.52 — 21 December 2026

V0.45–V0.52: versioned development terms acknowledgement, account/owner-site exports, optional analytics preference, privacy requests and manual erasure guard, scoped release APIs and baseline CSP, selected-route accessibility and local performance checks, local database backup/restore test, time-limited pilot invitations, pilot feedback/triage, and ten manual release evidence records. Six additive private tables and six scoped RPCs; commercial launch disabled. See docs/RELEASE_CANDIDATE.md. Real hosting, legal, tax, security, backup, accessibility, payment and pilot validation remain outstanding.

## V0.44 — 21 December 2026

V0.34–V0.44: server-authoritative test checkout, Connect sandbox, order and stock transitions, published QR menus, blog drafts/publication, aggregate analytics, SEO metadata, scoped coupons, in-app notifications, customer/founder support and usage/domain records. Added 12 private tables, 10 scoped RPCs and an active-order downgrade guard. All new public actions are opt-in. Test-only checkout, no real payments, shipping/refund transfers, or commercial authorization. See docs/GROWTH.md.

## V0.33 — 21 December 2026

Cumulative development release (V0.22.1, V0.23–V0.33). Privacy/cookie/development terms in Italian and English; final Forge/Pulse templates; atomic starter drafts; managed onboarding and founder queue; verified-domain request workflow; Stripe test checkout/webhook/portal; non-fiscal draft preparation; CRM, staff availability, appointments and test booking requests; inventory and opt-in public catalogue. Added 15 private tables without direct app-role table access. External integrations remain separately disabled unless configured and tested. No real payment, fiscal submission, order checkout or commercial launch. See docs/OPERATIONS.md.


## V0.13–V0.22 — Customer workspace, rendering, editor, media, publication and six templates · 2026-12-20

- V0.13: dedicated role-aware customer workspace for owned/assigned business sites, creation and links to account/team controls.
- V0.14: fixed shared standalone site renderer, responsive and locale-aware navigation.
- V0.15: versioned page/block documents, scoped DB validation, navigation and SEO, plan quotas.
- V0.16: visual section list, live device previews, settings, autosave, explicit save and revision conflicts.
- V0.17: brand name, logo, accent, palette, typography, radius, template preview/apply and preserved content.
- V0.18: private Storage media, validated decoded WebP, scoped path/checksum/quota and removal guard.
- V0.19: AAL2 publication, immutable snapshots, idempotency, history/rollback/unpublish and current-only public data.
- V0.20: Studio + Tavola starter sections, salon / restaurant.
- V0.21: Frame + Forma portfolio / professional.
- V0.22: Atelier + Terra retail showcase / hospitality.
- Twenty-two of 52 milestones are implemented as private development features; booking/commerce/contact submissions and domains/billing remain later milestones. Next: V0.23 Forge/Pulse.

## V0.12 — Super administration panel · 2026-12-20

- Added a bilingual founder-only administration dashboard with actual database counts, bounded customer/workspace/site/lead/audit records and searches.
- Added authenticated AAL2 super-admin RPCs, explicit operator bootstrap, private audit table, safe opt-in mode, development-plan and lead-status changes with reasons and stale-state guards.
- Existing tenant RLS is unchanged. Support and normal customer access is denied. No billing, impersonation, automatic role assignment, deletion, or unavailable future modules. Twelve of 52 milestones are included; next: V0.13 customer workspace.

## V0.11 — Roles, permissions and feature entitlements · 2026-12-20

- Added scoped business memberships, expiring email-bound one-time invitations, role changes and revocation.
- Replaced owner-only RLS with role-aware policies; team mutations and administrator draft creation require provider AAL2. Added TOTP authenticator enrollment/step-up to Account.
- Preserved Essential/Professional/Business plan catalogue (1/3/5 seats), enforced seat limits and downgrade constraints, exposed read-only future module eligibility. No purchases or billing.
- Added private platform-role assignment foundation, no cross-tenant access or admin panel yet. Eleven of 52 milestones are included; next: V0.12 super administration panel.

## V0.10 — Multi-tenant database foundation · 2026-12-20

- Introduced two additive, RLS-protected tables: one workspace per verified owner, private website draft records with tenant-scoped request IDs.
- Narrow authenticated RPCs use actual identity and explicit owner checks. Read-only table grants prevent direct mutations, ownership transfer and publication.
- The Account page supports explicit workspace and draft creation when separately enabled, with bilingual status and mobile layout. Temporary cap of three drafts is not a commercial plan.
- Added embedded PostgreSQL isolation tests, read-only catalogue verification and two-customer browser integration. Existing lead intake and Auth remain independent.
- Ten of 52 milestones are included; 74 localized public URLs and two protected account URLs. Next: V0.11 roles, permissions and feature entitlements.

## V0.09 — Authentication and account management · 2026-12-20

- Added bilingual sign in, register, verify email, forgot password, reset password, and a protected identity profile.
- Supabase Auth uses server-side SDKs, verified provider identity, HttpOnly cookie refresh, exact-origin API, and code-only confirmation/recovery email templates.
- Preview is read-only, real Auth is opt-in. No new SQL migration, organization/tenant records, admin roles, billing or workspace creation.
- Nine of 52 milestones are included; 74 localized public URLs plus two protected account URLs remain noindex. Next: V0.10 multi-tenant database foundation.

## V0.08 — Contact, leads and quotation system · 2026-12-20

- Added bilingual contact, guided demo and quotation request forms with explicit test mode, localized feedback and reference receipts.
- Connected template demonstrations and the pricing estimate to contact, with voluntary estimate inclusion and server-side price recalculation.
- Optional live intake uses an isolated Supabase migration, service-role-only RPC, durable idempotency and transactional submission limits; optional founder-only Resend notification.
- Default demo mode requires no setup and stores no enquiry data. Live intake must be deliberately enabled in a protected environment; no formal quotation, customer accounts or payments are implemented.
- Eight of 52 milestones are included; 64 localized content URLs remain noindex. Next: V0.09 — Authentication and account management.

## V0.07 — Template gallery and demonstrations · 2026-12-20

- Added all eight approved template concepts, with a searchable, filterable bilingual gallery and dedicated interactive demo pages.
- Added responsive desktop/tablet/mobile simulation, fictional appointment/class selections, menu and portfolio/project/property examples and sample shopping bag.
- Reused local original concept imagery; selected template and recommended plan pass into the pricing configurator without changing subscription values.
- Seven of 52 milestones are included; 62 localized content URLs remain noindex. No live bookings, orders, backend, or publishing. Next: V0.08 — Contact, leads and quotation system.

## V0.06 — Pricing and service configurator · 2026-12-19

- Added /it/pricing and /en/pricing with monthly/annual base plan choices, complete plan comparison, self-service/managed paths, and all 14 approved priced or quotation-only extras.
- Single integer-cent estimate engine separates annual, monthly and one-time amounts; calculates first/subsequent 12 months and estimated resource allowances. Manual page/language work is capped within publishing limits.
- Added URL-backed normalized selections, language-preserving estimates, reset and configuration-only copy links. No customer information or purchase submitted.
- Connected existing public pricing actions and plan/industry details; retained home pricing overview and previous milestones. All 44 localized URLs remain noindex.
- Six of 52 milestones are included. Next: V0.07 — Template gallery and demonstrations.

## V0.05 — Italian and English localization · 2026-12-19

- Persist deliberate language choice in a functional locale cookie; root and known unlocalized routes use that preference, with Italian fallback. Explicit localized URLs stay authoritative.
- Preserve route, query parameters and fragment during language switching.
- Generate page-level canonical and hreflang metadata for all 42 content URLs, with optional verified site origin and noindex retained.
- Add localized HTTP 404 pages and a bilingual unsupported-locale fallback.
- Centralize EUR, numeric, storage, calendar date and Rome-time timestamp formatting; check 506 ICU translation strings per language and minimize globally serialized client messages.
- Preserve 52 milestones; five are included. No backend, migrations or live deployment. Next: V0.06 — Pricing and configurator.

## V0.04 — Public navigation and service pages · 2026-12-19

- Replaced preliminary navigation with bilingual desktop disclosure menus, mobile navigation, a shared structured footer and breadcrumbs on new pages.
- Added six dedicated service detail pages, eight industry guides, service and industry indexes, How it works, and About (18 new pages per locale, 36 localized URLs).
- Mapped each industry to an approved template and suggested plan; service prices use the existing typed subscription catalog and managed setup prices.
- Linked homepage and project divisions into the new public architecture. Added locally served original AI-generated illustrative sector imagery.
- Preserved the homepage demo, both themes, design showcase and all 52 milestones; four milestones are included. No backend, account, checkout, booking or publication is implemented.
- Added localization/route and entitlement regression tests. Next milestone: V0.05 — Italian and English localization.

## V0.03 — Cinematic homepage · 2026-12-19

- Built the bilingual cinematic landing page with responsive product visualization, interactive concept demo, industry solutions, hybrid creation paths, template concepts, read-only planned pricing and FAQ.
- Added original AI-generated fictional concept photography compressed to a locally served WebP; no third-party image request.
- Added local-only headline, template, accent and device preview controls with reset.
- Kept verified portfolio and testimonials pending real pilot outcomes. No invented clients or statistics.
- Preserved both themes, design showcase, planning prices and 52 milestones; three are now included. No external services, migrations, registration, purchases or publishing.
- Extended test coverage. Next milestone: V0.04 — Public navigation and service pages.

## V0.02 — Global design system · 2026-12-19

- Introduced semantic light and dark themes with persistent System, Light and Dark choices.
- Added self-hosted Inter and Manrope variable fonts, Lucide icons and redistributable licenses.
- Created reusable buttons, cards, badges, alerts, labeled fields, inputs, selects, textareas, checkboxes and keyboard-accessible native dialogs.
- Added a bilingual interactive design-system showcase with local-only form validation and reset.
- Refactored foundation navigation, home page and project overview around shared design tokens and components.
- Extended test coverage to 12 unit tests and eight production browser tests.
- Preserved the commercial catalog and all 52 roadmap milestones; two milestones are now included. No new external services, payments, personal-data collection or database migrations. V0.03 is the cinematic homepage.

## V0.01 — The Foundation · 2026-12-19

- Initialized Next.js App Router, TypeScript, Tailwind CSS/PostCSS, next-intl and Zod with exact package versions and lockfile.
- Added configurable working brand and bilingual localized pages with Italian default, route-preserving language switch, and basic responsive preview.
- Added read-only approved subscription catalog, six planned divisions, eight template IDs and bilingual 52-milestone roadmap.
- Added health endpoint, 404 handling, preview noindex headers and robots file.
- Added initial design tokens, accessible navigation, reduced-motion handling, engineering docs, automated unit and browser tests and GitHub CI.
- No migrations, authentication, payment services, publishing engine or external resource provisioning are included. V0.02 is the global design system.
