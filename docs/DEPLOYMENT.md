# Installation and GitHub / Vercel setup

## Upgrade an existing V0.05 deployment

Do not create another repository or Vercel project. Extract the replacement source over your existing project (preserve `.git` and any private `.env.local`). Run `npm ci` and `npm run check`; commit the changed code and lockfile and push to your existing development branch. Verify `/it`, `/en`, `/it/services`, `/en/solutions`, both themes, the responsive navigation, and the existing design-system and homepage demo routes, using the protected preview. Check language preference via the root, query/hash preservation, a localized missing route, /it/pricing, /en/pricing and a managed annual estimate with extras. No migration or new required environment variables are needed.

## GitHub (first-time setup only)

Create a new private repository named `sitovela` (or an internal name of your choice). Upload the **contents** of the extracted project directory, not the enclosing ZIP or another nested folder. Ensure you include hidden files such as `.github`, `.gitignore` and `.env.example`.

Or use Git from the project directory (replace YOUR_USERNAME):

```bash
git init
git add .
git commit -m "SitoVela V0.11 roles permissions and feature entitlements"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/sitovela.git
git push -u origin main
```

The CI workflow runs the quality and browser tests for future pushes and pull requests. Avoid adding `node_modules`, `.next`, `.env.local` or secret keys to Git. The supplied ignore file excludes these.

## Vercel (optional, for protected development previews)

1. Sign in to your Vercel account and import the new GitHub repository.
2. Select Next.js as the framework and set the root directory to the directory containing `package.json` (normally the repository root).
3. Select Node 24.x. Keep the framework's default build settings and use the committed `package-lock.json`. If overriding installation, use `npm ci`.
4. Optional variables: `NEXT_PUBLIC_BRAND_NAME=SitoVela`. For Preview environments set `APP_ENV=preview` if you want to make the stage explicit. Optional `SITE_ORIGIN` is an absolute, verified site origin for canonical/alternate metadata. Leave unset until an origin is known; no secrets are needed.
5. Configure deployment protection before sharing or exposing the preview. If your account cannot protect it, keep working locally instead. Do not assume a private GitHub repository makes its Vercel deployment private.
6. Deploy; open the provided preview URL. Check Italian/English pages, the roadmap, the design system and appearance choices, mobile sizes and `/api/health`. Do not connect a public domain, collect payment or promote the preview commercially.

No live deployment or Vercel account configuration was performed by this release. Before commercial launch, verify the commercial hosting terms, resource costs and deployment/access-control choices in your own account.

## Environment variables

| Name | Scope | Default |
| --- | --- | --- |
| NEXT_PUBLIC_BRAND_NAME | Public, safe to show in browser | SitoVela |
| APP_ENV | Server, diagnostics only | Inferred from preview or Node runtime |
| SITE_ORIGIN | Server, build-time metadata | Unset (relative canonical/alternate URLs) |

A public brand variable is embedded at build time; rebuild after changing it. Never put secret keys into any `NEXT_PUBLIC_*` value. Before production, set SITE_ORIGIN to the verified HTTPS origin, rebuild and validate the metadata; the preview remains noindex regardless. No future credential placeholders are necessary until their corresponding feature is implemented.

## Rollback

The default V0.08 demo mode stores no enquiry data. If live intake is enabled, disable it before rolling back application code; keep the lead table and its records intact. Never drop or truncate it as a routine rollback. See [LEADS.md](LEADS.md) for setup, verification and operating instructions.

Node version reference: https://vercel.com/docs/functions/runtimes/node-js/node-js-versions

### V0.11 installation and root checks

In GitHub Desktop choose Repository → Show in Explorer. Copy the contents of the extracted ZIP directly into that directory, not into src. Keep .git and private environment files. The root package.json version must be 0.0.11; src/config/leads.ts and src/app/api/leads/route.ts must be direct descendants of src, never src/src. Default demo works after deployment with no extra setup. Enable optional features only by following LEADS.md, AUTH.md and TENANTS.md.

V0.11 defaults to read-only Auth and disabled workspace provisioning. Follow AUTH.md for Auth, then TENANTS.md for V0.10 and ACCESS.md for V0.11 SQL scripts and WORKSPACE_MODE. Keep V0.08 lead rows and tenant records intact during rollback.

For the basic public preview, no migration or extra environment variable is required. For actual tenant testing, run the migration on your dedicated Supabase test project, inspect verification results, and enable workspace mode only after the Auth flow works.

Do not rerun the V0.10 migration after V0.11. The V0.11 migration and read-only verification are required for live workspaces. TOTP setup/step-up and preview plan assignment are described in [ACCESS.md](ACCESS.md). No new environment variable or billing provider required.


### V0.12 administration setup

Apply V0.12 after V0.11, then run its read-only verifier. Do not apply V0.10 again. Use the exact confirmed founder identity in the manual bootstrap script; complete authenticator enrollment in Account. Add ADMIN_MODE=live only in the protected environment, keep the existing Auth and workspace configuration. No new secret is required. Full steps and pause procedure: [ADMIN.md](ADMIN.md).

Extract the contents of the V0.12 archive directly into the repository directory (not into src). Retain .git and private environment files. Root package.json must show 0.0.12 and src/app/api/admin/route.ts must be directly under src; no src/src nesting.


### V0.22 cumulative upgrade

Follow [BUILDER.md](BUILDER.md) for the combined V0.12–22 SQL, verifier, optional founder bootstrap, mode flags, private media storage, publication and protected rollout. The project root package.json version is 0.0.22. No src/src nesting. Do not copy secrets into Git.

### V0.33 cumulative upgrade

Follow [OPERATIONS.md](OPERATIONS.md) for the V0.22 → V0.33 SQL, read-only verifier, controlled test flags and existing Vercel hostname. Root package version 0.0.33. Do not rerun old migrations.

### V0.44 cumulative upgrade

Follow [GROWTH.md](GROWTH.md) for V0.33 → V0.44 migration and single-row verifier, Vercel flags and development tests. Package version 0.0.44.

### V0.52 cumulative upgrade

Follow [RELEASE_CANDIDATE.md](RELEASE_CANDIDATE.md) from V0.44. Confirm package 0.0.52, apply additive migration, run one-row verifier, use RELEASE_MODE=live only in a protected test environment. Keep secrets server-only and real payments off.

### V0.60 cumulative upgrade

Use [VALIDATION_INSTALL.md](VALIDATION_INSTALL.md) and [VALIDATION_HANDBOOK.md](VALIDATION_HANDBOOK.md) for the incremental V0.52 to V0.60 migration, additive verifier, configuration, MFA QA centre, optional pauses and actual hosted functional tests. Keep all existing settings and records; no commercial launch.
