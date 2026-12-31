# SitoConTe — V1.03 · Navigation and quality hotfix

**Private development milestone · 31 December 2026**  
Founder: Hussein AlRifai

**Upgrading from V1.02:** [docs/V1.03_NAVIGATION_HOTFIX.md](docs/V1.03_NAVIGATION_HOTFIX.md).

**Upgrading from V1.01:** [docs/V1.02_PUBLIC_ADDRESSES.md](docs/V1.02_PUBLIC_ADDRESSES.md).

**Start here for the new domain:** [docs/V1.01_DOMAIN_TRANSITION.md](docs/V1.01_DOMAIN_TRANSITION.md). SitoConTe is the new public identity of the existing SitoVela project. Do not rename database identifiers or rebuild the database.

**Already on V0.91 or V0.96?** Start with [docs/V1.00_INSTALL_AND_TEST.md](docs/V1.00_INSTALL_AND_TEST.md). One cumulative application-only update; no new SQL or required settings. Commercial launch remains disabled.

**Already on V0.76?** Follow [docs/BUSINESS_READINESS_INSTALL.md](docs/BUSINESS_READINESS_INSTALL.md). Apply the additive enquiry and sandbox lifecycle migration, run the verifier, then deploy. Public enquiries remain opt-in and test-only.

**Already on V0.75?** Follow [docs/READABLE_URLS_HOTFIX.md](docs/READABLE_URLS_HOTFIX.md). Application-only update; existing aliases are preserved, with no SQL or environment changes.

**Already on V0.61?** Follow [docs/COMMERCIAL_SANDBOX_INSTALL.md](docs/COMMERCIAL_SANDBOX_INSTALL.md) before deploying. Apply and verify the additive migration; automation is opt-in and sandbox-only.

**Already on V0.60?** See [docs/MFA_RECOVERY_HOTFIX.md](docs/MFA_RECOVERY_HOTFIX.md). This application-only fix adds authenticator verification to password recovery; no database or environment changes.

SitoConTe is a hybrid managed/self-service website-as-a-service platform intended for Italian small businesses. This repository includes the development roadmap through V1.03, including sandbox commercial features and controlled validation. It is a private development release with a working scoped website editor and snapshot-based preview publication, not a commercial launch.

**Already on V0.52?** Start with [docs/VALIDATION_INSTALL.md](docs/VALIDATION_INSTALL.md), then follow the full [founder validation handbook](docs/VALIDATION_HANDBOOK.md). The additive V0.60 migration installs 41 QA scenarios and the founder validation centre. No new required secrets. No live payments; functional and commercial readiness require actual evidence. If still on V0.44 install and verify V0.52 first.

## Start here (Windows, macOS or Linux)

1. Install Node.js 24 LTS (or a supported Node 24 release) from https://nodejs.org/ and Git from https://git-scm.com/.
2. Extract the ZIP. Open a terminal in the folder containing `package.json`.
3. Install exactly the locked dependencies:

   ```bash
   npm ci
   ```

4. Optional: copy `.env.example` to `.env.local`. The app works without it. On PowerShell: `Copy-Item .env.example .env.local`; on macOS/Linux: `cp .env.example .env.local`.
5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open http://localhost:3000. You should land on the Italian home at `/it`. Try the interactive homepage preview. Switch to EN and select **The project** to inspect the approved planning prices and 60 milestones. Open **Templates** to explore all eight responsive demonstrations, then select **Configure this template** to take the template selection into Pricing. Open **Pricing** to compare the plans and configure a shareable estimate. Open **Design system** from the footer to test the bilingual component library; change the appearance setting to compare System, Light and Dark.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Redirects to remembered language, or Italian by default |
| `/it`, `/en` | Cinematic localized landing page, interactive example, industries, concept gallery, planned prices and FAQ |
| `/{locale}/services`, `/{locale}/services/{service}` | Six planned service divisions and individual detail pages |
| `/{locale}/solutions`, `/{locale}/solutions/{solution}` | Eight industry guides, planned template and plan recommendations |
| `/{locale}/how-it-works`, `/{locale}/about` | Customer journey and founder-led project information |
| `/{locale}/pricing` | Dedicated plan comparison, subscription/creation selections, optional services and live estimate |
| `/{locale}/templates`, `/{locale}/templates/{id}` | Searchable gallery and eight interactive fictional previews |
| `/{locale}/contact` | Contact, demo or quotation request with optional estimate context |
| `/{locale}/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` | Bilingual account entry and recovery, read-only by default |
| `/{locale}/account` | Verified private profile, assigned workspaces, team and entitlements; redirects anonymous visitors |
| `/{locale}/account/privacy` | Optional private privacy requests, data downloads, pilot participation and feedback |
| `/{locale}/admin/qa` | Founder-only MFA validation centre, 41 test cases, hosted/local evidence, history, diagnostics and archive |
| `/api/qa` | Founder-only scoped validation API; build-bound mutations and historical read-only exports |
| `/{locale}/admin/release` | Optional founder-only MFA release evidence centre, privacy and pilot queues |
| `/api/release`, `/api/release-admin` | Scoped, authenticated JSON operations, disabled by default |
| `/api/auth` | Server-side Supabase Auth operations, disabled by default |
| `/api/mfa` | Optional TOTP enrollment and step-up, disabled with workspace mode |
| `/api/workspace` | Optional role-scoped provisioning and team access, disabled by default |
| `/{locale}/workspace/growth?workspace={id}` | Plan-scoped commerce, content, reporting, notifications, support and usage workspace |
| `/{locale}/admin/support` | MFA-verified founder support desk |
| `/s/{site}/{lang}/tools/{catalog,menu,blog}` | Opt-in public catalogue/test cart, restaurant menu and published articles |
| `/s/{site}/{lang}/tools/blog/{post}` | Published plain-text article |
| `/api/growth`, `/api/public-growth`, `/api/support-admin`, `/api/menu-qr` | Scoped growth mutations, public test quote/submission/count, founder support and QR download |
| `/api/leads` | Same-origin, server-validated intake (demo by default) |
| `/it/project`, `/en/project` | Planning-only pricing, service divisions and roadmap |
| `/it/design`, `/en/design` | Interactive design-system documentation and local form demo |
| `/api/health` | Minimal JSON status, application version and launch flag |
| `/robots.txt` | Crawling disallowed for this development release |

For a complete route map (including valid service and solution slugs), see [docs/PUBLIC_NAVIGATION.md](docs/PUBLIC_NAVIGATION.md). Unknown locale and page paths return HTTP 404. The language switch preserves the matching page, query and fragment and remembers deliberate selection. Explicit localized URLs always win; Italian is the initial default. See [docs/LOCALIZATION.md](docs/LOCALIZATION.md).

## Deployment

Follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Use a private GitHub repository and a protected Vercel preview, or work locally. Do not buy or connect a commercial domain yet. The name is a working brand pending clearance.

## Commands

| Command | Action |
| --- | --- |
| `npm run dev` | Development server |
| `npm run lint` | ESLint |
| `npm run typecheck` | Next route types and TypeScript type check |
| `npm test` | Vitest unit tests |
| `npm run test:translations` | Translation key and ICU message contract validation |
| `npm run build` | Create production build |
| `npm start` | Run built application |
| `npm run check` | Lint, typecheck, unit tests, smoke-runner tests and production build |
| `npm run smoke -- https://your-deployment.example` | Read-only GET checks of health, routes, status and headers |
| `npm run test:qa-live` | Local simulated founder validation, build identity and evidence |
| `npm run test:pause-live` | Local simulated registration/public-action pauses and existing-user access |
| `npm run test:database` | Local PostgreSQL security fixture and migration tests |
| `npm run test:growth-live` | Browser flow with local fictional provider: checkout, menu QR, blog and support |
| `npm run test:auth-live` | Browser integration with fictional Auth/REST provider backed by local PostgreSQL |
| `npm run test:e2e` | Browser smoke tests against a production build; install Chromium first |

For browser testing, run `npm run build`, then `npx playwright install chromium` and `npm run test:e2e`. On Linux CI use `npx playwright install --with-deps chromium`. An existing compatible Chromium can be selected using `PLAYWRIGHT_CHROMIUM_PATH`.

## Where to make changes

- `src/config/brand.ts`: working brand, version and founder configuration.
- `src/config/mfa.ts`, `src/server/mfa-intake.ts`, `src/components/mfa-panel.tsx`: TOTP step-up. See [docs/ACCESS.md](docs/ACCESS.md).
- `src/config/workspaces.ts`, `src/server/workspace-*.ts`, `src/components/workspace-panel.tsx`: tenant foundation, owner-only data and private draft creation. See [docs/TENANTS.md](docs/TENANTS.md).
- `src/config/auth.ts`, `src/server/auth-*.ts`, `src/server/account-session.ts`, `src/components/auth-*.tsx`: verified identity and optional Supabase Auth. See [docs/AUTH.md](docs/AUTH.md).
- `src/config/leads.ts`, `src/components/contact-form.tsx`, `src/server/lead-intake.ts`, `src/server/lead-settings.ts`: contact intake, validation and optional persistence/notification.
- `supabase/migrations/20261220_008_lead_intake.sql`: optional isolated lead intake migration; see `docs/LEADS.md` before enabling.
- `src/config/templates.ts`, `src/components/template-gallery.tsx`, `src/components/template-demo.tsx`, `src/styles/templates.css`: template catalog, gallery and interactive previews.
- `docs/TEMPLATES.md`: demo behavior and future integration boundaries.
- `src/config/pricing.ts`: add-on catalog, validated estimate configuration and integer-cent calculations.
- `src/components/pricing-experience.tsx`, `src/styles/pricing.css`: pricing and estimator UI.
- `docs/PRICING.md`: calculation rules, exclusions and future integration boundaries.
- `src/config/catalog.ts`: planned subscription values in cents, service divisions and template identifiers.
- `src/config/roadmap.ts`: all 60 milestones, IT and EN.
- `src/messages/it.json`, `src/messages/en.json`: translation dictionaries.
- `src/i18n/`: routing, translation loading, locale preference, metadata and shared formatters.
- `docs/LOCALIZATION.md`: language behavior and authoring guide.
- `src/app/globals.css`: page-level layout, typography and responsive styles.
- `src/styles/tokens.css`: semantic design primitives and light/dark theme values.
- `src/styles/components.css`, `src/components/ui/`: reusable component styles and implementations.
- `src/components/theme-provider.tsx`: system and manual appearance preferences.
- `docs/DESIGN_SYSTEM.md`: design-system usage and accessibility notes.
- `src/app/[locale]/`: localized App Router pages.
- `src/config/public.ts`: valid public route IDs and service-to-plan, industry-to-template mappings.
- `src/components/public-content.tsx`, `src/components/site-header.tsx`, `src/components/site-footer.tsx`: shared page, navigation and footer components.
- `src/styles/public.css`, `public/images/industry-concepts.webp`: public page styles and local AI-generated industry concept imagery.
- `docs/PUBLIC_NAVIGATION.md`: public route guide and release boundaries.
- `src/config/home.ts`, `src/components/home-demo.tsx`, `src/components/home-preview.tsx`: concept demo and homepage content IDs.
- `src/styles/home.css`: landing styling and responsive rules.
- `public/images/italian-concepts.webp`: original AI-generated concept photography served locally.
- `docs/HOMEPAGE.md`: feature boundaries and visual decisions.
- `src/app/api/health/`: operational smoke check.
- `tests/`: domain and design-token unit tests, plus browser tests.

## Important boundaries

V0.60 defaults to read-only authentication (no accounts created) and a test-only enquiry workflow: no submission data is stored or emailed. Optional live intake requires the isolated Supabase migration, server-only environment variables, a reviewed privacy notice and protected deployment; see [docs/LEADS.md](docs/LEADS.md). Live mode saves enquiries, not binding quotations, payments or subscriptions. Optional protected live Auth supports email verification and password recovery; optional workspaces, team access and entitlements require V0.10 and V0.11 migrations and WORKSPACE_MODE=live. See docs/ACCESS.md. Founder-only administration requires the V0.12 migration, explicit verified role bootstrap, ADMIN_MODE=live and authenticator verification. See [docs/ADMIN.md](docs/ADMIN.md). Publishing is opt-in for authorized protected previews; there is no commercial readiness. No Stripe account is needed for demo or non-billing development. V0.33 adds optional test-only Stripe checkout and portal, managed project requests, CRM, appointments, fiscal preparation and inventory. No live payments. The planning prices and roadmap are informational only. No indexing is permitted; **noindex and robots.txt are not access control**.

The code's marketing language should be read in the context of a development preview. We will not expose any real commercial onboarding until the complete release is validated.

## Founder administration

For the founder-only overview, customer/workspace/site and lead records, development-plan and lead-status changes, audit log and installation/verification steps, see [docs/ADMIN.md](docs/ADMIN.md). The optional console is disabled by default; no new Vercel variables are required for demo mode.

## Customer workspace and website builder

See [docs/BUILDER.md](docs/BUILDER.md) for all V0.13–22 features, cumulative migration, verification, environment flags, customer flow, permissions, storage, publication, safe pause and known limits.

## Next milestone

V0.23 — Forge and Pulse templates. The public pages are private development previews, not a fully functional sales funnel.

## Upgrading from V0.11

Keep the existing Git repository and protected Vercel project. Extract the full replacement source into the existing project directory, keeping the existing `.git` and private `.env.local` (if present). Commit the updated source and lockfile, then run `npm ci` and `npm run check`. No migration or new environment variables are required for default demo mode. For upgrading the live development workspace already at V0.22, apply the V0.23–V0.33 migration and follow [docs/OPERATIONS.md](docs/OPERATIONS.md). See [docs/BUILDER.md](docs/BUILDER.md) for the historical V0.12–V0.22 prerequisite. See [docs/AUTH.md](docs/AUTH.md) for optional protected auth setup and the email templates. For opt-in live enquiry intake, follow [docs/LEADS.md](docs/LEADS.md). Optional `SITE_ORIGIN` sets absolute metadata URLs; leave it unset while the production hostname is undecided.
