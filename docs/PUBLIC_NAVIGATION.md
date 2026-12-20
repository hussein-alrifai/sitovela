# V0.04 public navigation and service pages

This milestone provides the public information architecture for current preview content. All routes have equivalent Italian and English content; Italian is the default. Common route slugs are intentionally locale-neutral. V0.05 now preserves route path, query and fragment and remembers deliberate language selection. See [LOCALIZATION.md](LOCALIZATION.md).

## Public routes

Replace {locale} with it or en.

| Route | Content |
|---|---|
| /{locale}/ | Cinematic landing page, demo, creation paths, template concepts, read-only pricing, FAQ |
| /{locale}/services | Six service divisions |
| /{locale}/services/websites | Planned website builder and publishing |
| /{locale}/services/booking | Planned service and staff booking |
| /{locale}/services/commerce | Planned shop, catalogue, order and payment tools |
| /{locale}/services/growth | Planned SEO, reporting, CRM and marketing |
| /{locale}/services/care | Planned hosting, domain connection, maintenance and support |
| /{locale}/services/studio | Optional paid managed setup and quoted manual work |
| /{locale}/solutions | Eight industry guides |
| /{locale}/solutions/salons | Studio template |
| /{locale}/solutions/restaurants | Tavola template |
| /{locale}/solutions/professionals | Forma template |
| /{locale}/solutions/photographers | Frame template |
| /{locale}/solutions/retail | Atelier template |
| /{locale}/solutions/hospitality | Terra template |
| /{locale}/solutions/trades | Forge template |
| /{locale}/solutions/fitness | Pulse template |
| /{locale}/how-it-works | Hybrid creation paths and seven-step planned customer journey |
| /{locale}/about | Mission, principles, founder and project status |
| /{locale}/pricing | V0.06 pricing comparison, plan selection and estimate |
| /{locale}/templates | V0.07 searchable, filterable gallery |
| /{locale}/templates/{id} | Studio, Tavola, Frame, Forma, Atelier, Terra, Forge, Pulse (lowercase slugs) |
| /{locale}/contact | V0.08 enquiries, guided demo requests and quote requests |
| /{locale}/login, /{locale}/register, /{locale}/verify-email, /{locale}/forgot-password, /{locale}/reset-password | V0.09 authentication entry and recovery |
| /{locale}/account | Private verified profile (redirects when anonymous) |
| /{locale}/project | Approved planning prices and development roadmap |
| /{locale}/design | Internal interactive design system |
| /{locale}/#templates | Existing visual template concepts |
| /{locale}/#demo | Existing local interactive concept demo |
| /{locale}/#pricing | Existing read-only pricing overview |
| /{locale}/#faq | Existing frequently asked questions |

There are 37 public content routes per language (74 localized public URLs) plus two protected localized account routes. The minimal health API and robots route remain unlocalized. Invalid slugs and locales return 404.

## Navigation

The logo returns home. Desktop services and solutions use disclosure buttons with aria-expanded, aria-controls and ordinary link lists, not application menus. Keyboard users can activate buttons with Enter/Space and move with Tab. Escape closes an open disclosure and restores focus; on mobile a second Escape closes the expanded navigation. Pointer interaction outside the header closes open disclosures. The mobile nav expands in document flow (not a modal). Nested pages have breadcrumb navigation; the shared footer exposes all implemented content and the design system. The language and theme controls remain available while mobile navigation is closed.

## Content and design

- The six service pages explain planned features and applicable current planning prices.
- The eight industry guides map to the founder's eight planned template IDs. Suggestions are informational, not entitlement decisions. Booking is only Professional/Business, commerce only Business; studio managed fees are optional one-time charges in addition to subscription. Hospitality is a property showcase/enquiry flow, not a hotel channel manager.
- Existing concepts are not real customer sites. A newly generated six-scene industry contact sheet is compressed to WebP and served locally with CSS positioning; earlier restaurant/retail concept photos are reused. The photos are AI-generated illustrations, not real businesses.
- Existing shared theme tokens and fonts are reused, with cinematic dark service introductions in both themes and theme-responsive surrounding pages.
- Metadata titles/descriptions reflect individual pages; V0.05 adds canonical and alternate language metadata. All remain noindex.

## Deliberate boundaries

The plan has a dedicated pricing/configurator from V0.06; see [PRICING.md](PRICING.md). The template gallery and demonstrations are included from V0.07; see [TEMPLATES.md](TEMPLATES.md). Contact/lead/demo/quote requests are included in V0.08, demo by default; see [LEADS.md](LEADS.md). Registration, email verification, login and password recovery are included in V0.09; see [AUTH.md](AUTH.md). V0.10 adds an optional private workspace and draft records inside Account; see [TENANTS.md](TENANTS.md). Journal/blog (V0.38), help centre (V0.43), legal workflow (V0.45), operational status/monitoring (V0.44 and later), and verified portfolio/testimonials (after genuine pilots) are not implemented here. No dead links to nonexistent routes, pretend storefront, enrollment flow or placeholder purchase actions are added. Public nav exposes working pages or real existing homepage anchors. No new configuration is needed in default demo mode. Optional live intake has a separate migration and server-only configuration.

## Source

src/config/public.ts — canonical slugs/template/service/plan mappings. src/components/public-content.tsx — reusable page renderers. src/components/site-header.tsx and site-footer.tsx — responsive navigation. src/styles/public.css — layouts. src/messages/it.json and en.json — translated copy. Tests verify the mappings, locale parity and valid route/status behavior.
