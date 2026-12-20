# V0.22 Architecture decisions — cumulative history

## Approved specification

The founder's specification (version 1.0, 11 December 2026) defines hybrid creation, Italy first, bilingual operation, three plans (€19 / €39 / €69 monthly), cinematic design, and a complete commercial launch. Brand is configurable and subject to formal checks.

## Original implementation boundary (V0.01–V0.11; later changes below)

The App Router uses a locale-specific root layout. The root proxy redirects to the remembered language or Italian; known unlocalized content routes use the same policy. Explicit localized routes are authoritative. Unsupported routes return real localized 404s or a bilingual global fallback. next-intl loads typed translation dictionaries by locale; ICU contracts and key parity are tested. Licensed, self-hosted Manrope and Inter variable fonts are bundled through Fontsource, with system font fallbacks.

The original project overview is a **read-only planning catalog**, not an entitlement engine. Money is represented in integer cents. The 52 roadmap milestones are kept in a central typed data module; the first eleven milestones are marked included, all later milestones planned.

At that stage, the customer-facing workspace and privileged admin endpoint were still planned. V0.12–V0.22 introduce those protected routes (see later sections). Future Supabase tenant IDs, database policies, domain routing, cache isolation, Stripe Billing and Connect, file access, and publication states must be designed independently of this planning display. Client-side catalog information is not proof of a subscription.

The private preview uses noindex/robots, response headers, and no remote data entry or third-party tracking. The local design-system form is a transient demonstration. These are preliminary hardening controls, not a complete security audit or an access-protection mechanism.

## Design system and browser state

V0.02 centralizes semantic colors, spacing, typography, shapes, motion and focus rules in CSS tokens. Reusable UI primitives live under `src/components/ui`; the gallery exercises them without backend dependencies. The localized layout wraps pages in a client-side next-themes provider. Its persistent appearance state is the browser setting (`sitovela-theme`); the default follows the operating system. Translation remains route-based and independent of theme; deliberate language switching persists a separate host-only preference cookie. Native dialog provides a modal and keyboard dismissal; the browser tests verify focus restoration. See [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

## Homepage implementation

V0.03 adds a server-rendered localized landing page, reusable concept mockups, and one client-side interactive preview. Approved prices render from the existing typed catalog, never from duplicated hard-coded subscription values. The demo has no network submission, no storage and no publishing engine. Original fictional imagery is served locally as a WebP. The hero keeps a dark cinematic stage in both themes; the surrounding UI responds to preference. Motion is limited to a CSS entrance/interaction with reduced-motion fallback. Portfolio and testimonials are deferred to real verified evidence. See [HOMEPAGE.md](HOMEPAGE.md).

## Localized public route architecture

V0.04 adds fixed static localized routes and generated service and solution details. Valid slugs and template/plan relationships are typed in src/config/public.ts; service plan availability for booking and commerce comes from the approved catalog flags. Page-specific metadata and noindex remain in place. Navigation uses disclosure buttons, not ARIA application menus; groups close on Escape, outside click or navigation. Mobile navigation expands within the document flow. Footer links point to implemented public content or homepage sections; unimplemented transaction routes are not exposed. See [PUBLIC_NAVIGATION.md](PUBLIC_NAVIGATION.md).

## Localization contracts

V0.05 introduces centralized allowed locale paths, locale-aware metadata, the language switch with query/hash preservation, a 365-day functional preference cookie, and locale-aware formatting. Server-rendered translations use full typed dictionaries; Client Component providers receive only the namespaces needed by their UI. See [LOCALIZATION.md](LOCALIZATION.md).

## Pricing estimate architecture

V0.06 adds a dedicated bilingual pricing route. The pure planning catalog and validated calculation functions live in src/config/pricing.ts and use integer cents. Browser configuration is encoded as supported query parameters, not a stored customer record. The selected plan, creation path and extras are deliberately not entitlements; prices, tax, scope and permissions must be validated server-side in commercial billing and quotation milestones. See [PRICING.md](PRICING.md).

## Future implementation order

- V0.07–0.08: templates and leads.
- V0.09–0.19: authentication, tenant model, permissions and actual builder engine.
- V0.20–0.26: templates, onboarding and domains.
- V0.27–0.46: commercial billing, business modules, notifications, legal and data tools.
- V0.47–0.52: security/accessibility/performance checks, recovery, pilots and release candidate.
- V1.0: commercial launch only after all gates pass.

## Engineering standards

Pin direct dependencies and preserve the lockfile. Validate at data boundaries. Prefer Server Components; add Client Components only for browser state/interactions. Store private keys server-side. Never hard-code production credentials. Review dependencies and update them deliberately. Keep database migrations additive and review authorization separately from UI restrictions. Generate a changelog and test evidence for each version.

Reference documentation:
- https://nextjs.org/docs/app
- https://next-intl.dev/docs/routing/setup
- https://nextjs.org/docs/app/getting-started/proxy
- https://tailwindcss.com/docs/installation/framework-guides/nextjs

The Next.js experimental `globalNotFound` convention is enabled for unmatched routes across locale-specific root layouts. It is exercised by the HTTP smoke test; review this convention when upgrading Next.js.

## Template demonstrations

V0.07 uses a single typed template catalog, reusing approved industry mappings. The gallery filters its list through validated URL state; search is transient. A responsive container-query preview renders fictional industry content with React local state. No iframe, customer record, publishing or separate site deployment is created. The pricing estimate retains an optional validated template ID; price calculations are unchanged. See [TEMPLATES.md](TEMPLATES.md).

## Lead intake

V0.08 adds one localized contact route and one Node server endpoint. The intake defaults to a no-persistence demo; optional protected live mode uses a narrow standalone Supabase table and invoker RPC restricted to the service role. The endpoint validates a bounded body, checks origin, rebuilds estimate snapshots and stores before attempting optional founder notification. Acknowledgement, idempotency and submission limits are enforced at intake. Authentication, tenant tables, CRM, formal quotation generation and notification retries remain separate later milestones. See [LEADS.md](LEADS.md).

## Authentication identity

V0.09 uses Supabase Auth identity, server-only SDKs and HttpOnly cookie sessions. Signup, email-code verification, password sign-in, recovery and profile changes use bounded same-origin requests. Account-only proxy refreshes session cookies; the account page and profile mutation verify provider user identity again, requiring confirmed email. Request-only recovery clients never publish a browser session. Identity metadata is not authorization. Auth is disabled by default and does not automatically create tenant records. Optional explicit workspace provisioning is added in V0.10; team membership follows in V0.11. See [AUTH.md](AUTH.md).

## Tenant foundation

V0.10 introduces `sitovela_workspaces` (unique verified owner) and `sitovela_websites` (tenant foreign key, draft only, tenant-scoped request ID). RLS and table SELECT grants allow owner-only reads; the only authenticated writes are two bounded, fixed-schema RPCs that derive ownership from `auth.uid()` and verify confirmed identity from Auth. The website RPC locks the caller-owned workspace, preserves idempotency, and enforces a three-draft preview cap. Same-origin server API uses the authenticated session/publishable key, never a service-role key. Workspace mode is separately disabled by default. Storage, members, permissions, billing and publishing are deferred. See [TENANTS.md](TENANTS.md).

## Roles and entitlement layer

V0.11 migrates owner-only RLS to scoped workspace membership and content role policies while preserving existing rows. Invitation codes are random, hashed, expiring and bound to confirmed email. Team seats (owner plus active/pending) are transactionally checked; the exact public plan catalogue is validated against DB limits. Owner changes and business-admin draft creation require provider AAL2; platform roles are separate private assignments with no tenant bypass. Plan updates are database-operator-only; billing and module implementations remain inactive. See [ACCESS.md](ACCESS.md).


## Founder console

V0.12 adds opt-in protected /it/admin and /en/admin pages and same-origin POST /api/admin. Server and database independently check the live verified identity; database requires the assigned super_admin role and provider AAL2 and locks the role per transaction. Explicit bounded projections and audited mutations are separate from customer RLS. Private audit rows have no application table grants. Only development plans and lead follow-up status can be changed; payments, real subscriptions and future modules are inactive. See [ADMIN.md](ADMIN.md).


## V0.13–22 site document and renderer

The private versioned JSON document is scoped to an existing site project and workspace. Fixed shapes, plan quotas and media references are checked at the database as well as in the app; saves use an optimistic revision. Publications are immutable documents with an active pointer and idempotent audit events, one active site per workspace. The standalone public route reads only the active version; media is decoded and re-encoded server-side, privately stored and retrieved by checked asset ID/hash. See BUILDER.md.
