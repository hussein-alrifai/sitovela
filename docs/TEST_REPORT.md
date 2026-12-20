# V0.06 verification — 20 December 2026

Fresh installation and production regression verification of the finalized 19 December implementation.

| Check | Result |
|---|---|
| Clean ZIP extraction and npm ci | Passed |
| ESLint and TypeScript | Passed |
| Unit suite | 31/31 passed |
| Optimized production build | Passed |
| Chromium browser regression suite | 29/29 passed |
| All localized content URLs | 44/44 checked, noindex retained |
| Production dependency audit | No known vulnerabilities at the time checked |

Pricing-specific coverage includes all approved amount and cadence values, integer-cent totals, limits, URL validation, mixed cadence, managed setup, locale switching, copy link scoping, mobile/keyboard and no-JavaScript fallback. The full public route suite checks all 44 localized content URLs and noindex.

The website remains a protected development preview. No commercial launch, backend or external payment/invoicing services are configured. No full WCAG audit, cross-browser certification or independent security audit has been performed.

The final ZIP contains the independently tested source with this updated verification note.
