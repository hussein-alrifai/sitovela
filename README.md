# SitoVela — V0.01 · The foundation

**Private development milestone · 19 December 2026**  
Founder: Hussein AlRifai

SitoVela is a hybrid managed/self-service website-as-a-service platform intended for Italian small businesses. This repository implements milestone V0.01 of the approved Founder’s Business and Product Plan. It is not a finished website builder or public launch.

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

6. Open http://localhost:3000. You should land on the Italian home at `/it`. Switch to EN and select **The project** to inspect the approved planning prices and 52 milestones.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Redirects to Italian by default |
| `/it`, `/en` | Responsive, localized foundation previews |
| `/it/project`, `/en/project` | Planning-only pricing, service divisions and roadmap |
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
- `src/app/globals.css`: preliminary tokens and styles for the next design-system release.
- `src/app/[locale]/`: localized App Router pages.
- `src/app/api/health/`: operational smoke check.
- `tests/`: component-free domain tests and browser tests.

## Important boundaries

V0.01 does not collect personal data, authenticate users, create tenants, publish customer websites, collect payments or represent a legally ready commercial platform. No Supabase project, Stripe account or Resend credentials are needed today. The planning prices and roadmap are informational only. No indexing is permitted; **noindex and robots.txt are not access control**.

The code's marketing language should be read in the context of a development preview. We will not expose any real commercial onboarding until the complete release is validated.

## Next milestone

V0.02 — Global design system: accessible tokens, typography assets and licensing, component library, responsive layout rules, light/dark themes and reusable interactions. V0.03 will then deliver the full cinematic home page.
