# V0.03 homepage · Design and implementation

The founder's specification sets the sequence: benefit and actions, product demo, industry solutions, how it works, template previews, pricing, real portfolio/customer stories, FAQs and final conversion action. This release implements that sequence as a private development preview.

## Design decisions
- A midnight cinema stage with electric-blue illumination, responsive browser/phone previews and a restrained entrance animation. The stage stays dark in both themes; other areas use semantic light/dark tokens. The existing header, project page and design-system gallery remain intact.
- Three fictional template concepts: Forma (professionals), Tavola (restaurants), Atelier (retail). The other five planned templates remain in the catalog and are deferred to future template milestones. These are illustrated mini-sites, not functioning production templates.
- Three original photographic scenes were generated with AI for this release. The single asset, italian-concepts.webp, is compressed locally and displayed using CSS positioning. No external image URL is requested. The sites and photographs are not real customer projects. Replace concept imagery with user/customer-approved visual content as needed.
- The hero primary action links to creation paths; secondary links to the concept gallery. In the private preview, final calls to action link to the project plan rather than an unavailable signup or checkout. There is no fake account form.
- Motion is deliberately limited to an entrance and short interactions; no autoplay video or tracking, and reduced-motion preference disables animation. No invented testimonials, stats, customer names or sales claims.
- The homepage summarizes the approved €19/€39/€69 monthly catalog with managed setup, annual prices and selected plan limits. The detailed configuration flow is V0.06, not implemented here.

## Interactive preview
The concept preview is a working UI demo: select one of three concepts, type an example headline (up to 70 characters), change the accent, toggle desktop/mobile, reset. Controls are labeled and changes are local React state, reset on reload. The preview browser uses a reserved fictional .example address; mock navigation and actions are display-only. Real publishing, editor structure, drafts, content and account infrastructure are later milestones. Do not enter real customer information.

Content and IDs: src/messages/{it,en}.json (landing namespace); src/config/home.ts. The page uses existing catalog.ts, not a second billing source. Components: src/components/home-preview.tsx, home-demo.tsx. Styling: src/styles/home.css.

## Next
V0.04: public navigation and service pages. V0.05: localization depth. V0.06: pricing/configurator. V0.07: dedicated template gallery and demonstrations. V0.08: contacts and leads. No new environment variables are required for V0.03.
