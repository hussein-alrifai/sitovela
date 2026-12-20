# V0.08 verification — 20 December 2026

The verification covers the public UI, bilingual route catalog, validated intake, pricing snapshot, and optional persistence/notification adapter.

| Check | Result |
|---|---|
| ESLint and TypeScript | Passed on release source |
| Unit suite | 44/44 passed on release source |
| Production build | Passed on release source |
| SQL migration and rerun | Executed in a local embedded PostgreSQL engine: roles, RLS/grants, new/duplicate/conflicting submissions, email limiter, retained rows checked |
| Provider API adapter | Mocked HTTPS storage and notification success/failure, retries and limits checked |
| Visual review | Contact page desktop dark/light and Italian mobile; overflow checks at 320, 390, 1150 and 1440 widths |

The release browser suite includes the six new intake tests plus the 35 previous regression tests, covering 64 localized content URLs and noindex. See the accompanying release message for the final clean archive regression result.

Live provider credentials, actual Supabase project and Resend delivery have not been tested or configured. Demo mode is default. No independent code/security audit, full WCAG certification, production abuse test or cross-browser certification has been performed. Protect the preview. The quote flow requests a manual review, not a binding quotation.
