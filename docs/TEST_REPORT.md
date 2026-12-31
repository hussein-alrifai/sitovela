# V1.03 — Local verification
- `npm run check` passed (lint, Next type generation and TypeScript, 138 unit tests, 4 smoke tests, and optimized production build).
- New built-server growth HTTP regression test passed against the simulated Supabase provider; it verified automatic alias assignment, publication, strict UUID-only management mutation, public menu visibility, legacy UUID redirect, and menu QR via readable alias.
- The existing full browser-driven growth test is corrected to extract the UUID from the private editor rather than from the shortened publication link.
- Two browser scroll regression tests are included (ordinary navigation and explicit anchors). Chromium's actual executable is unavailable in this execution environment; interactive browser tests were not run here. Verify on the deployed site and GitHub Actions.
- No changes to SQL migrations, production Supabase, environment variables, or commercial payment controls.
