# V0.07 — Template gallery and demonstrations

The eight designs follow the founder's approved plan. Each is a fictional example, not a customer's site or a functional business management system.

| Template | Industry | Suggested plan | Example interaction |
|---|---|---|---|
| Studio | Salons and barbers | Professional | Service and sample appointment time |
| Tavola | Restaurants | Professional | Menu examples and sample prices |
| Frame | Photographers | Essential | Portfolio example selection |
| Forma | Professionals | Professional | Consultation and sample time |
| Atelier | Retail | Business | Add/remove sample products; quantity and total |
| Terra | Hospitality | Essential | Property/stay examples |
| Forge | Trades | Essential | Project examples |
| Pulse | Fitness | Professional | Class and sample time |

## Behavior and boundaries

- The gallery's all/appointments and services/store/showcase filters use a validated `type` URL parameter. Language switching retains that parameter. Search matches translated descriptions, names and industries; it is local transient state. Invalid filters fall back to all. Without JavaScript, the gallery exposes all eight designs.
- Individual routes use stable lowercase slugs under `/{locale}/templates/{id}`. Each preview uses its own palette, type and visual layout. Existing original AI-generated concept imagery is served locally.
- Device buttons constrain the preview's width (desktop available width, tablet up to 760px, mobile up to 390px). CSS container queries adapt the displayed site to preview width; this is a responsive simulation, not separate deployed devices.
- Sample choices are transient React state and can be reset. Bag quantities are limited to ten per product; sample prices are localized illustrative amounts, unrelated to subscriptions. Sample times don't represent availability. There is no checkout, booking submission, contact form, payment, account or external data collection.
- Select Configure this template to open the existing pricing configurator with the selected template and the approved industry plan. A lower plan may be selected with a warning; the choice itself has no charge. Query parameters preserve the selection during configuration, sharing and language switching. Reset clears it.
- Customer site generation, editing, publishing and real industry modules belong to later milestones. No new environment configuration or database migration.
- All pages remain bilingual and noindex. Keep the deployment private/protected.
