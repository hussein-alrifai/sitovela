# V0.08 — Contact, leads and quotation requests

## Start with demo mode

Deploy the ZIP into the existing repository root. No database or credentials are required. Open Contact (Contatti), select a general enquiry, guided demo or quotation request, and use invented contact details. Test receipts are labelled DEMO, nothing is saved or emailed, and no booking/order/contract is created. The pricing and template pages can prefill catalog-only estimate context; customers may opt out.

## Optional protected live intake

Do not enable on an unrestricted public site yet. Complete privacy review, retention and deletion procedures, anti-abuse testing and live provider testing before any real collection. Noindex alone does not protect a deployment. The founder must supply a real reviewed privacy-notice URL, not a placeholder. This milestone does not contain final legal text or establish a retention period.

1. Create a dedicated test Supabase project (do not mix with Eatable or other projects). In SQL Editor, run the file `supabase/migrations/20261220_008_lead_intake.sql`. This creates only `public.sitovela_lead_requests`, two indexes, and `public.sitovela_submit_lead`. It can be rerun without deleting rows.
2. Run `supabase/verify-v0.08.sql`. RLS must be true. anon and authenticated must have no read/insert/update or function execute access; service_role should have those privileges. There is deliberately no customer/admin browser access yet.
3. In the Vercel project settings add the following server-only environment variables for the protected deployment. Do not put keys in NEXT_PUBLIC_* or commit them.

| Variable | Value |
|---|---|
| LEAD_INTAKE_MODE | live (set last) |
| LEAD_ALLOWED_ORIGIN | exact verified HTTPS origin, no path or trailing route |
| LEAD_PRIVACY_URL | actual reviewed HTTPS privacy notice URL |
| SUPABASE_URL | HTTPS Supabase project origin |
| SUPABASE_SERVICE_ROLE_KEY | legacy Supabase service_role JWT from the dedicated project; keep private |
| LEAD_HASH_SECRET | strong random secret of at least 32 characters; generate e.g. with `openssl rand -hex 32` |

Optional notifications: set all three or none — RESEND_API_KEY (sending-only key if possible), LEAD_NOTIFY_FROM (email address from verified sending domain), LEAD_NOTIFY_TO (founder's private inbox). The email includes only the type and request reference, not the visitor's contact details or message. No customer confirmation email is sent in this milestone. Partial or invalid configuration disables intake instead of reporting a false success.

4. Redeploy, open the exact approved URL, send an invented test request. A real receipt should be a UUID, not DEMO. In Supabase Table Editor open `sitovela_lead_requests` and confirm there is precisely one row. Verify saved estimate structure and notification_state. Check a quotation request via Pricing and a demo request via a template.
5. A row is saved before optional email is attempted. Notification states are not_configured, pending, accepted (provider accepted, not guaranteed delivery), or failed. Check pending/failed manually; no automatic retry worker or delivery webhook is present. For test cleanup, delete only the specific fictional rows in Table Editor. No data migration is needed on routine changes.
6. Disable intake immediately by setting LEAD_INTAKE_MODE=demo and redeploying if a provider or policy is not ready. Existing leads stay in the database; preserve and protect them. The real intake is not a public launch switch.

## Operator workflow

Use the restricted Supabase dashboard as the temporary inbox. Reference identifies the saved enquiry; kind is contact/demo/quote; status may be manually updated to new/contacted/quoted/closed. Review the submitted business name and message, contact the requester manually, and discuss scope before preparing a binding quotation. No automatic quote PDF, approval, invoicing, or sales email workflow is implemented. Full secured super administration is V0.12; multi-tenant database foundation V0.10; CRM V0.32.

## Safeguards and limitations

- Server-side Zod validation, JSON-only bounded request body, exact origin check in live mode, honeypot, explicit acknowledgement, no PII in query strings, and no uncontrolled provider recipient or user-controlled amount.
- The server reconstructs a versioned normalized estimate in EUR cents from the validated catalog. It never trusts a submitted total. The received estimate isn't an offer or tax calculation.
- The restricted RPC uses transactional serialization, checks duplicate request ID and HMAC of normalized payload before applying limits, then permits at most 3 new submissions per normalized email in 15 minutes and 60 new requests globally in an hour. Retries with the original ID/payload return the same reference. A changed payload with reused ID conflicts. The email hash and payload fingerprint are keyed; raw IP addresses are not stored. Do not rotate the hash secret without planning deduplication behavior.
- These limits and honeypot are useful for controlled tests but do not replace a production bot challenge, WAF and monitoring. The global cap can be exhausted by abuse. No auto-retry worker, no automatic retention job, no public lead read API and no public admin login. No personal data is logged by the application; review hosting/provider logging before public usage.
- The SQL migration was designed against Supabase's Postgres service roles; verified locally with an embedded PostgreSQL engine, not on your actual Supabase project. Provider interactions are tested using mocked HTTPS responses; no real email is sent in testing.
- Supabase function permissions reference: https://supabase.com/kb/troubleshooting/how-can-i-revoke-execution-of-a-postgresql-function-2GYb0A
- Resend sending and idempotency reference: https://resend.com/features/email-api
