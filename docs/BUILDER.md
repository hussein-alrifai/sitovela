# V0.13–V0.22 — Customer workspace and website studio

## Upgrade from V0.11

This cumulative release includes V0.12 plus milestones V0.13–V0.22. Back up the dedicated test database before migration. Keep the existing website ZIP/repository at hand. Prior V0.10 and V0.11 must be installed. V0.08 lead intake remains optional. **Do not rerun V0.10 or V0.11 after the new migration.**

Choose one installation method:
- Run the packaged combined upgrade SQL (V0.12 + V0.13–22 in one transaction), followed by the V0.22 read-only verifier.
- Or execute the two files in `supabase/migrations/` in order: V0.12 admin, then V0.13–22 builder. Run `supabase/verify-v0.22.sql`. Do not run both installation methods unnecessarily.

The migration adds private tables, a private media bucket and a restrictive direct-access storage policy for that bucket only. It preserves existing Auth accounts, leads, workspace, site-project and team records. The bucket name is dedicated to this project; do not use it for unrelated files. No old rows are removed. Check the verifier: six private tables with RLS true and direct application-role access false; twelve public RPCs with correct grants; private WebP-only bucket; restrictive policy; original team and new site quota guards; one-live-site index; two existing tenant policies. If SQL Editor only shows the last result, run each SELECT separately. Stop on any error or unexpected result.

Founder console: optionally run the separate editable bootstrap script only after confirming your own account UUID and verified email, as described in [ADMIN.md](ADMIN.md). Leave all optional modes disabled until the corresponding setup is complete.

## Vercel setup

Extract the ZIP into the existing repository root with GitHub Desktop. Preserve .git and your private local environment files. Root package.json version must be 0.0.22. Copy the full archive contents, not a nested src folder. Use Node 24.x, npm ci and npm run build. Keep the existing V0.09 Auth and V0.10/V0.11 workspace settings. On a protected Vercel preview, add these environment settings according to the features you need:

| Variable | Value | Purpose |
| --- | --- | --- |
| ADMIN_MODE | live | Founder-only console after role bootstrap/MFA |
| BUILDER_MODE | live | Customer workspace/editor |
| PUBLISH_MODE | live | Explicit preview-site publication (requires builder live) |
| MEDIA_MODE | live | Image upload/download/removal (requires builder live and server secret) |
| SUPABASE_SERVICE_ROLE_KEY | your existing server-only service role/secret key | Storage object I/O only; reuse the existing key if configured for leads; never use NEXT_PUBLIC_ |
 
All four mode flags default to disabled. The builder works without media mode, and draft editing works without publication mode. Public website data and published image metadata are available through narrow public RPCs only after explicit publication; the app flag alone does not revoke database-level publication. **Do not publish test secrets, personal information or customer work without permission.** Vercel access protection protects the deployment, not direct Supabase RPCs. The project still uses noindex globally; never rely on noindex for privacy.

## Customer workflow

1. Sign in, open Account and create your business workspace (if none exists). Select **Customer workspace**. Your own and assigned workspaces appear only if permitted; use the selector for more than one. Create a website project or open an existing V0.10 project. The three-project development preview guard remains; one active published site per workspace is enforced by DB.
2. Open **Design**, preview a template and explicitly apply it. Before the first save, a new template can supply its starter sections. After initial save, switching templates preserves all existing page content and branding; the separate "Use template theme" action applies its default tokens. Original six styles: Studio (salon/service/price/team), Tavola (menu/hours/allergen text), Frame (portfolio/gallery), Forma (professional/services/team/FAQ), Atelier (retail collection showcase), Terra (hospitality/gallery/location).
3. **Pages**: add a page with a unique URL slug for a given language. Add a language by creating its home (slug `home`) first. The original Italian/English platform remains bilingual. Site content supports Italian, English, French, German and Spanish, edited manually; nothing is automatically translated. Count distinct slugs separately from distinct languages (5/15/30 pages, 1/2/5 languages from plan). Set titles, descriptions and menu inclusion. The default home is protected from removal. Internal navigation links use the same language.
4. **Editor**: select a page, then a section. Add/reorder/remove fixed section types, edit heading/body, choose a fixed layout, attach a media image and descriptive alt text, add structured repeated items, FAQs, menu items with optional business-provided allergen notes, and CTA link. Use `page:contact` or a safe HTTPS URL. No arbitrary HTML, JavaScript, CSS, embedded iframe or externally loaded image URL. Location, booking, contact, products and menu blocks are informational showcases; they do not transact or collect submissions. No invented testimonial or business statistics are supplied. Hero sample image in the editor is explicitly marked as illustrative and is never published. Upload your own images and enter accurate business details.
5. The preview shares the published rendering component, with desktop/tablet/mobile widths. A valid draft autosaves after ~1.4 seconds of inactivity or manually with Save draft. New starter content is not persisted until you edit or explicitly save. Invalid fields and quota conflicts prevent saving. Concurrent saves compare revisions; on conflict, keep the current unsaved content, download a local backup if needed, then reload. There is no automatic offline synchronization or import of draft backups. Closing a tab with unsaved edits triggers a browser warning where supported. Text fields allow plain single-paragraph text.
6. **Media**: if enabled, choose a JPEG/PNG/WebP input (up to 3.8 MB, 25 million decoded pixels). The server verifies format, decodes, resizes to at most 2400 pixels, strips metadata and re-encodes WebP (up to 4 MB). File names are display text only. Database stores a random asset ID, checksum and bytes; path is workspace/site/ID, never a caller-controlled path. Ready uploads appear in the editor/image selection and logo choice. Each image attached to blocks/items requires alt text. Storage limits include pending/deleting assets and a temporary safety cap of 1,000 objects per workspace. The private bucket denies direct application token access, even if a generic permissive Storage policy exists; server uses the service key only for scoped object operations, never browser-exposed. Downloads recheck role/published references and SHA-256, with no-cache responses. Remove only unreferenced images; every historical publication version protects referenced media. Pending/deleting outcomes remain accounted for if storage operations fail. If upload or finalization times out, reconcile exact pending reservation and object in the dedicated test project; never automatically remove ready or referenced assets. No orphan cleanup scheduler yet.
7. **Publication**: owner or business administrator must verify authenticator from Account (AAL2). Editors can save content but cannot publish. Ensure draft is saved and internal button links valid. Select Publish saved draft, review the warning, explicitly confirm. The site is served from `/s/<website UUID>/<site language>/<slug>`, no platform header, reading only the activated immutable snapshot. The link opens from Publication. Custom domains, subdomains and host routing are V0.26. The global deployment remains protected/noindex; published preview RPCs are deliberately public. Unpublishing changes the live pointer and blocks new public reads/image downloads; copies already downloaded cannot be revoked. Publishing/rollback requires no direct file write and does not change ordinary tenant RLS. Restore an older version to create a new live snapshot; working draft is preserved. Temporary cap of 50 publication snapshots per project protects preview resources; no automatic deletion or version pruning.
8. Test separate accounts, media isolation and plan constraints before opening any real service. The new downgrade guard also checks existing drafts/current live snapshots for page/language/storage quotas; role and seat triggers from V0.11 still apply. The plan is a development assignment, not a paid subscription.

## Permissions

- Owner: scoped read/edit, with AAL2 for publication.
- Business administrator: scoped read, AAL2 for editing, media changes and publication.
- Content editor: scoped read/edit/media, never publication.
- Employee/store manager, platform support and unrelated tenant: no content editor access.
- Super administrator: only narrow V0.12 console RPCs; no implicit tenant-editor access or impersonation.
- Anonymous: only currently published snapshot and exact referenced ready image, never drafts/the media library.

Every mutation locks the workspace and rederives verified role, checks quotas and scope; publication additionally compares expected draft revision and expected active version, preserves idempotency per request ID. Public and protected renderer/REST responses are not shared-cached. The database is the authorization boundary, not the UI mode switches. No actual payments, lead capture on customer sites, booking, orders, stock, domains, email automation, public merchant checkout, deletion, or commercial launch is included.

## Safe pause

Set BUILDER_MODE, PUBLISH_MODE, MEDIA_MODE and ADMIN_MODE to demo as appropriate, redeploy; this stops the corresponding app route. To prevent public RPC reads directly, revoke public-read EXECUTE from anon/authenticated **or unpublish** using the authorized workflow before turning off app publication. For a database-level pause revoke the affected V0.22 functions from authenticated/anon and server-finalize from service_role; this does not drop tables, delete media or change live pointers. Reapplication of the upgrade restores grants. Review before resuming; never roll back by deleting the private tables or storage bucket. Retain the protected V0.11 data. No production rollback rehearsal has been performed.

## Test evidence and remaining work

The local browser integration uses a fictional provider and actual embedded PostgreSQL for Auth claim/RPC behavior, plus in-memory Storage and actual Sharp image processing. No real Supabase/Vercel project was accessed. Tests do not establish hosted bucket configuration, service key, MFA, rate limits, email, production traffic, image abuse defenses, concurrency at scale, accessibility compliance or backup/restore. Commercial launch is later. Next scheduled V0.23: Forge and Pulse templates. The public gallery still has all eight concept demonstrations; the six implemented builder templates are separate, fixed rendering configurations.
