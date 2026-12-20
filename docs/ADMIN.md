# V0.12 — founder-only super administration console

## What is actually operational

The console provides real, bounded database reads for email-based Auth accounts (including unconfirmed ones), workspaces, website drafts, optional V0.08 leads and private audit events. Search is literal and paginated at 25 rows, up to 401 pages; audit pagination freezes its time boundary so audit-read events do not continually shift the list. Other lists can change as new records are created; refresh after a change. The overview contains database counts only (no invented revenue). Leads are unavailable when V0.08 was not installed. Founder can change development-plan assignments (existing seat/role restrictions enforced) and follow-up status for leads, with a reason and optimistic expected state. No quote is generated or email sent by changing status. Lead messages are rendered as text, not markup.

No founder account is provisioned automatically. There is no browser role-assignment, impersonation, customer deletion, account suspension, broad export, direct database editing, domain management, billing, or support access. Later modules will be connected to this console; template catalogue remains read-only in the public preview. All prices are unchanged. This is a private development milestone, not a production-ready operations system.

## Installation in the dedicated test project

1. Preserve a database checkpoint. Confirm V0.10 and V0.11 have been applied. Do not rerun earlier migrations (V0.10 in particular would restore old policies). V0.08 lead intake is optional. Run the entire `supabase/migrations/20261220_012_super_administration.sql` once. It is additive and transactional; does not delete existing records.
2. Run `supabase/verify-v0.12.sql` separately. Expect audit RLS true, all three application-role access flags false, zero audit policies; four public RPCs with SECURITY DEFINER, empty search path and authenticated=true only; private helper and schema access false; original tenant policy count 2. Lead availability may be false. Assigned super admins should be 0 until bootstrap unless already assigned deliberately in V0.11.
3. In the protected existing website, sign up/sign in with **your own verified founder email**, from Account configure an authenticator and verify it. Use a private, controlled account. Keep your recovery information protected; the app does not yet support factor recovery.
4. Supabase → Authentication → Users: look up the exact confirmed founder user's UUID and email. Open `supabase/bootstrap-admin-v0.12.sql` and replace **both placeholders** with that account. Run once in SQL Editor. The unedited script deliberately fails. It refuses an unconfirmed/mismatched identity or a different existing super admin. No default email/UUID is assumed. The operator can verify the count using the read-only verifier. If multiple admins or a conflicting role were previously created manually, stop and review the private role table rather than arbitrarily overwriting assignments.
5. Keep existing Auth/live workspace environment variables, and add `ADMIN_MODE=live` in the protected Vercel environment. Only these variables activate the app; the SQL grants themselves are enforced independently. Deploy the new source. Do not add any service-role key for administration.
6. Sign in, open Account, verify the authenticator for the current session, then select **Super administration**. Direct URLs are `/it/admin` and `/en/admin`. Ordinary customers receive a 404 and the API refuses requests. An assigned founder at password-only assurance sees a step-up screen, not data. Support role is deliberately denied.
7. Test only fictional accounts: create a separate customer workspace, review it in Workspaces and change its preview plan with a brief reason. Verify the customer sees the changed entitlements and Audit log contains an event. Check lead status if V0.08 is present. Check another customer cannot visit either console URL or call any admin RPC. If MFA/provider setup is not working, stop rather than weakening checks.

## Permission and audit boundary

Every cross-tenant read and mutation is a fixed RPC with a fresh verified identity, database-held super_admin role and provider AAL2 check. The role row is locked during the operation, so a role removal in another transaction cannot leave an action executing after that removal commits. Tenant RLS stays unchanged. The application uses the existing publishable key and server-held session cookies, exact Origin, bounded JSON, strict response projection and no-store headers. The role gate discloses only the caller's own eligibility. Customer or support tokens cannot invoke these RPCs successfully, even when bypassing the application. The optional app flag is not an RPC permission switch.

The private audit table records successful console reads (section, actor UUID, time) and successful status/plan mutations (explicit target UUID, prior/new state, reason, actor UUID, time), in the same transaction. No generic table write endpoint or direct table grant exists. No raw search terms, invitation hashes, credentials, Auth metadata, full contact contents, or payment data are written to these audit events. Use only a short operational reason, not personal data. Failed/denied requests and out-of-band SQL operator actions are not recorded by this application audit table; provider/DB logging, log retention and tamper-resistant external storage must be designed and tested before real customers onboard. PostgreSQL operators can alter database records, including audit data. The console is not an immutable external compliance log.

## Safe pause and removal

Set `ADMIN_MODE=demo` and redeploy to stop app admin routes without affecting customer Auth/workspace flows. The SQL RPCs remain reachable by a valid privileged project token until privileges or role are removed. To pause all admin RPCs, run as operator:

```sql
revoke execute on function public.sitovela_admin_gate(),public.sitovela_admin_read(text,text,integer,timestamptz),public.sitovela_admin_change_plan(uuid,text,text,text),public.sitovela_admin_change_lead(uuid,text,text,text) from authenticated;
```

To remove the founder's role permanently, first verify their exact UUID, then delete only that row from `sitovela_private.platform_roles` using an exact UUID predicate. Review your recovery plan to avoid locking yourself out. Do not delete Auth users or audit events. Reapplying V0.12 restores its RPC grants but does not restore removed roles. Keep audit history; the V0.11 customer operations remain independent.

## Verification limits

Local tests exercise embedded PostgreSQL with fictional Auth claims and a local fictional provider; they do not prove hosted Supabase configuration or production performance. Test hosted bootstrap, MFA, RPCs, cache controls, role removal, invitation and plan constraints with controlled accounts before commercial use. Production rate limiting, backup/restore, retention, recovery, load, concurrency and independent security/accessibility audits remain scheduled. No hosted account, Vercel project or real customer data was used by this release.
