# SitoVela — V0.03 · Cinematic homepage

**Private development milestone · 19 December 2026**  
Founder: Hussein AlRifai

SitoVela is a hybrid managed/self-service website-as-a-service platform intended for Italian small businesses. This repository implements milestones V0.01–V0.03 of the approved Founder’s Business and Product Plan. It is not a finished website builder or public launch.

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

6. Open http://localhost:3000. You should land on the Italian home at `/it`. Try the interactive homepage preview. Switch to EN and select **The project** to inspect the approved planning prices and 52 milestones. Open **Design system** to test the bilingual component library; change the appearance setting to compare System, Light and Dark.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Redirects to Italian by default |
| `/it`, `/en` | Cinematic localized landing page, interactive example, industries, concept gallery, planned prices and FAQ |
| `/it/project`, `/en/project` | Planning-only pricing, service divisions and roadmap |
| `/it/design`, `/en/design` | Interactive design-system documentation and local form demo |
| `/api/health` | Minimal JSON status, application version and launch flag |
| `/robots.txt` | Crawling disallowed for this development release |

Unknown locale and page paths return HTTP 404. The locale switch preserves the matching page. Italian is the initial default; localization is route-based, not a persistent language cookie.

## Deployment

Follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Use a private GitHub repository and a protected Vercel preview, or work locally. Do not buy or connect a commercial domain yet. The name is a working brand pending clearance.

## Commands

| Command | Action |
| --- | --- |
| `npm run dev` | Development server |
| `npm run lint` | ESLint |
| `npm run typecheck` | Next route types and TypeScript type check |
| `npm test` | Vitest unit tests |
| `npm run build` | Create production build |
| `npm start` | Run built application |
| `npm run check` | Lint, typecheck, unit tests and production build |
| `npm run test:e2e` | Browser smoke tests against a production build; install Chromium first |

For browser testing, run `npm run build`, then `npx playwright install chromium` and `npm run test:e2e`. On Linux CI use `npx playwright install --with-deps chromium`. An existing compatible Chromium can be selected using `PLAYWRIGHT_CHROMIUM_PATH`.

## Where to make changes

- `src/config/brand.ts`: working brand, version and founder configuration.
- `src/config/catalog.ts`: planned subscription values in cents, service divisions and template identifiers.
- `src/config/roadmap.ts`: all 52 milestones, IT and EN.
- `src/messages/it.json`, `src/messages/en.json`: translation dictionaries.
- `src/app/globals.css`: page-level layout, typography and responsive styles.
- `src/styles/tokens.css`: semantic design primitives and light/dark theme values.
- `src/styles/components.css`, `src/components/ui/`: reusable component styles and implementations.
- `src/components/theme-provider.tsx`: system and manual appearance preferences.
- `docs/DESIGN_SYSTEM.md`: design-system usage and accessibility notes.
- `src/app/[locale]/`: localized App Router pages.
- `src/config/home.ts`, `src/components/home-demo.tsx`, `src/components/home-preview.tsx`: concept demo and homepage content IDs.
- `src/styles/home.css`: landing styling and responsive rules.
- `public/images/italian-concepts.webp`: original AI-generated concept photography served locally.
- `docs/HOMEPAGE.md`: feature boundaries and visual decisions.
- `src/app/api/health/`: operational smoke check.
- `tests/`: domain and design-token unit tests, plus browser tests.

## Important boundaries

V0.03 does not collect personal data, authenticate users, create tenants, publish customer websites, collect payments or represent a legally ready commercial platform. No Supabase project, Stripe account or Resend credentials are needed today. The planning prices and roadmap are informational only. No indexing is permitted; **noindex and robots.txt are not access control**.

The code's marketing language should be read in the context of a development preview. We will not expose any real commercial onboarding until the complete release is validated.

## Next milestone

V0.04 — Public navigation and service pages: expand the public page architecture and service detail pages. The V0.03 homepage is a private preview, not a fully functional sales funnel.

## Upgrading from V0.02

Keep the existing Git repository and protected Vercel project. Extract the full replacement source into the existing project directory, keeping the existing `.git` and private `.env.local` (if present). Commit the updated source and lockfile, then run `npm ci` and `npm run check`. No database migrations or environment variable changes are required.
