# V0.05 — Italian and English localization

## Language selection and routing

- Italian (`it`) is the initial default; English (`en`) is fully supported. The Italian market remains primary.
- Every known public content path exists in both languages: 37 public routes per language, including service and industry detail pages.
- A deliberate normal activation of a header language link stores `sitovela-locale` (it/en only) in a host-only functional cookie, SameSite=Lax, path=/, 365 days; Secure on HTTPS. No identifier or tracking data is stored.
- Visiting `/` or a known unlocalized content path uses that validated preference. Otherwise it redirects to Italian, with the original query preserved. Accept-Language is intentionally not used. Redirects are temporary, private/no-store and vary on Cookie.
- Explicit /it and /en URLs always render their own language, without overwriting the preference. API, assets and unrecognized unprefixed URLs are not redirected.
- The switch links preserve the known counterpart, current query (including repeated parameters) and current fragment. On missing localized pages, switching goes to the corresponding home. Without JavaScript, the links still navigate to the correct localized route; preference writing and live query/fragment preservation require JavaScript.
- Missing known-language pages return HTTP 404 in that language, and unmatched/unsupported locales return a neutral bilingual HTTP 404.

## Search metadata

Each of the 74 public content URLs has its own localized title, description, canonical, it/en alternates and Italian x-default, plus Open Graph locale (it_IT or en_IE). Noindex and the robots restriction remain throughout this private development release. By default canonical and alternate paths are relative, because the public domain has not been chosen/verified. Set the optional server-side SITE_ORIGIN to the verified absolute HTTPS origin, without path, credentials or query, and rebuild before final launch metadata verification. HTTP is allowed for development; no fabricated production hostname is configured. Canonical and alternates intentionally omit query/fragment. Locale-neutral slugs remain stable. Metadata is not an access-control mechanism or a claim that pages are indexed.

## Translation authoring

- src/messages/it.json and en.json are the authoritative dictionaries (981 non-empty ICU strings per language). Keep identical keys and compatible ICU arguments, styles and plural controls. Do not copy English content as a placeholder for Italian.
- src/i18n/messages.ts defines typed loaders and the shared header/footer message selection. Server Components receive full dictionaries; client providers only receive required UI namespaces. Add nested providers when introducing client-side interactive content.
- src/i18n/paths.ts controls recognized public route paths and their counterparts. Update the path registry when a new page is introduced; metadata helpers and the language link use it.
- Run npm run test:translations while editing translations; the full unit suite parses ICU messages, validates key/argument parity and formatting. Run npm run check and npm run test:e2e before release.
- Business names, brand names, template names/IDs and route slugs are intentionally locale-neutral. The currently implemented public copy, UI labels, accessibility text and error pages are localized. Future customer-authored content is not automatically translated.

## Display formatting

Use src/i18n/format.ts: integer cents for money (EUR, preserving nonzero minor units), locale number formatting, MB/GB allowances, ISO date-only (UTC to avoid timezone drift), and timezone-qualified timestamps shown in Europe/Rome. Italian uses it-IT and English uses en-IE for European date/currency presentation. Store values in unlocalized numeric/ISO form; format them only for display. No currency conversion is performed. Display formatters are not billing or entitlement logic.

## Release boundary

This completes localization infrastructure and the currently existing public preview, not localization of future dashboards, user-generated websites, actual legal notices, emails, Stripe checkout, or support tools. Those features need their own bilingual review when implemented. No backend or database migration is needed. The functional cookie contains only the language preference; final privacy and cookie disclosure still need legal review. Keep the preview protected and do not claim commercial launch readiness.
