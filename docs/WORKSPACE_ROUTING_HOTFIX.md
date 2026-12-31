# V0.91 — Workspace navigation recovery

Install only the update archive if production is already V0.90. Overlay its files at the repository root, preserving paths, commit, and deploy. No SQL, Supabase settings, or environment variables change. No published website, account, or plan is modified.

After deployment, check /api/health for 0.91. Sign in to a business owner account and open /en/workspace/operations, /en/workspace/operations?module=crm and /it/workspace/growth. One eligible workspace redirects to its scoped URL. Several eligible workspaces show a chooser. No eligible workspace shows an explanatory page. Explicit foreign or duplicate workspace IDs are rejected; authentication and API authorization are unchanged. Locale-aware links retain query parameters.

If the browser still shows a loading failure, check the Vercel runtime logs for that exact request and timestamp; a client/network fault or runtime exception is separate from the missing workspace parameter.
