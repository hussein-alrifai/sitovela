# V0.76 — Persistent readable website URLs

Applies on top of V0.75. No database migration or environment variable changes.
Existing aliases, published snapshots, account data and UUID-based routes remain intact.

1. Extract the update ZIP and overlay its contents on the repository root.
2. Commit and push to main; wait for a successful Vercel deployment.
3. Open an already-published site's alias in a private window, e.g.
   https://sitovela.vercel.app/s/beepure.
4. Verify the browser address stays /s/beepure (HTTP 200, not a redirect).
5. Click Contact, the brand logo and Home. Contact uses the readable alias in
   /s/beepure/it/contact; Home returns to /s/beepure.
6. If enabled, test alternate languages, public tools and menu QR links.
7. Confirm the original UUID URL still works; an unknown alias returns 404.
8. Using a test website, unpublish and check both alias home and subpages
   return 404. Publish again and confirm both work.
9. Check /api/health reports version 0.76 and commercialLaunch remains false.

The public proxy internally rewrites the short homepage. All public page and
tool routes resolve the alias to a verified published UUID internally. Media,
analytics, booking and catalogue operations retain the actual UUID.
UUID-shaped aliases are rejected to prevent routing ambiguity.
Existing custom-domain routing is unchanged.
