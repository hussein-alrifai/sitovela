# V0.11 — Roles, permissions and feature entitlements

## Scope and rollout

Milestone 11 preserves the pricing catalogue and the V0.10 workspace/draft records. All workspaces start on the **Essential development plan**. Nothing is purchased, billed or provisioned automatically. Plan assignments are test configuration by the database operator only. There is no Stripe integration or self-upgrade endpoint. The original owner can create one business workspace and participate in up to ten invited workspaces (temporary protected-test guard). The owner counts as one team seat. The three-draft preview safety cap remains unchanged and is not a paid entitlement.

1. Back up/checkpoint the dedicated SitoVela test database. If you have not applied V0.10, follow `TENANTS.md` first. Do not rerun V0.10 after V0.11; that would replace the newer website RPC/policies with old owner-only ones. V0.08 lead intake is separate and optional.
2. In Supabase SQL Editor run the complete `supabase/migrations/20261220_011_access_entitlements.sql` once, then `supabase/verify-v0.11.sql` separately. The migration is additive and transactional; does not delete Auth users, lead records, workspace or website rows. Stop on any error or unexpected verifier result. Expected: five RLS-enabled tables; only workspace/website SELECT grants for authenticated; no direct writes or anonymous access; two role-based SELECT policies; seven scoped RPCs with empty search path and restricted grants; exact 1/3/5 team limits; private schema usage false for anon/authenticated and downgrade guard true. Run individual SELECTs separately if your editor shows only the final result.
3. Keep the V0.09 Auth and V0.10 `WORKSPACE_MODE=live` settings. No new key or environment setting required. In your dedicated Supabase project's Auth configuration, ensure TOTP authenticator enrollment and challenge/verification are enabled; review provider rate limits and recovery safeguards. Test using only controlled accounts. Deploy preview with Vercel access protection; noindex is not access control. Without a configured Auth project and live workspace mode the public preview continues to operate without live provider calls.
4. Open **Account** after login. Create a workspace if you do not already own one. You will see Essential plan limits. For testing multi-seat access, use the manual plan assignment below. Deploying the app alone never grants a paid subscription.
5. The owner chooses **Set up or verify authenticator**. If no verified factor exists, select **Set up authenticator**; add the temporary manual setup key as a time-based (TOTP) account in an authenticator app and enter the six-digit authenticator code. Verified factors can be challenged again on a later sign-in. The app does not expose a verified-factor removal/reset endpoint. If setup is interrupted before verification, enroll again (the pending unverified factor is replaced). Never share the setup secret, take screenshots of it, or store it in logs. TOTP recovery and support procedures must be validated before real customers use the platform. This release intentionally supports TOTP only; do not remove another verified factor to use it. Ordinary identity/profile and owner draft creation continue at email/password assurance; sensitive team operations and business administrator draft creation require provider AAL2. Platform role recognition also requires AAL2. MFA is step-up, not a fully mandatory site-wide login gate.
6. On a Professional or Business test workspace, use **Team access** to create an invitation for a specific email and role. Copy/share the one-time 64-character code privately to the intended person. No email is automatically sent; the code expires after 48 hours and is held only as a SHA-256 hash in the DB. Do not place codes in URLs or screenshots. If the code is lost, revoke and make another invitation. The pending invitation reserves a team seat until accepted, revoked or expired. The recipient registers/confirms the same email, signs in, enters the code in Account and joins. Members with their own workspace can choose the assigned workspace. The owner can change or remove non-owner members and revoke pending invitations after authenticator step-up. Ownership cannot be transferred, and owner/platform roles cannot be invited or set through this interface.
7. Verify two separately signed-in accounts. An editor sees only assigned website drafts, cannot create a draft or manage members. An AAL2 business administrator can create a draft but cannot manage members or billing. Employee and store-manager roles do not see website drafts; they have eligible booking/commerce access only on plans permitting those modules. Owner's team roster and email addresses are visible only to the AAL2 owner. Removing a member removes future access immediately at RLS/RPC level (previously viewed data cannot be clawed back). Unrelated users receive no tenant records.

## Test plan assignment — operator only

In SQL Editor, inspect your test workspace ID using the Table Editor, verify the intended business/name and ID, then set the **single** workspace's preview plan. Replace the placeholder with the exact selected UUID; do not run a broad update.

```sql
update public.sitovela_workspaces
set plan_id = 'professional'
where id = 'REPLACE_WITH_EXACT_WORKSPACE_UUID'::uuid
returning id, name, plan_id;
```

Use `business` only for testing Business, or `essential` to return to the initial plan. Only one row should be returned. The trigger refuses downgrades that cannot fit active/pending seats or their roles. Remove/revoke the relevant access first; no rows are automatically removed. App customers have no direct update permission. There are no paid add-ons yet; they are part of future billing/entitlement changes. All prices remain exactly as planned.

| Plan | Pages | Site languages | Storage MB | Team seats incl. owner | Booking | Commerce | Products |
|---|---:|---:|---:|---:|---|---|---:|
| Essential | 5 | 1 | 500 | 1 | No | No | 0 |
| Professional | 15 | 2 | 2000 | 3 | Yes | No | 0 |
| Business | 30 | 5 | 5000 | 5 | Yes | Yes | 100 |

Team seat and role assignment limits are enforced by DB now. Other limits and module eligibility are stored/calculated and validated against the catalogue; the relevant page builder, storage, booking, commerce and payment operations do not yet exist. Future module write APIs must check both role and entitlement and enforce quotas transactionally. No direct mutation endpoint should rely on the display flags alone.

## Permission boundaries

| Business role | Workspace access | Draft read | Draft creation | Team management | Future eligibility |
|---|---|---|---|---|---|
| Owner | Own | Yes | Yes | AAL2 only | Business/billing, content, enabled bookings/commerce |
| Business administrator | Assigned | Yes | AAL2 only | No | Operations, content, enabled bookings/commerce |
| Content editor | Assigned | Yes | No | No | Pages/media |
| Employee | Assigned | No | No | No | Booking module on permitted plan; assigned records in later milestone |
| Store manager | Assigned | No | No | No | Commerce module on permitted plan |

Platform super administrator and platform support are distinct **private DB assignments**, never workspace memberships or editable Auth metadata. This migration adds the assignment table and recognizes AAL2 only for future platform roles; **neither can bypass tenant RLS or access another tenant's workspace in V0.11**. No platform assignment is automatically made. The founder-controlled admin bootstrap and auditable management UI are V0.12. Support cross-tenant access remains scoped, explicit and audited in future releases, not global impersonation. Visitor/shopper public/order-scoped capabilities do not exist yet.

The public API uses bounded JSON, exact Origin, verified provider identity, no-store responses, server-only HttpOnly cookies and the project publishable key. SQL independently derives identity from Auth, uses AAL2 from trusted signed JWT claims, explicitly checks tenant role, locks per workspace before mutation, preserves invitation and seat constraints, and refuses client-selected owner, plan, or platform roles. RLS policies enforce workspace membership/draft role, direct Auth table writes are revoked, invitation hashes/platform assignments are private. The application preview flag is not a DB permission switch. RPCs remain callable by valid project tokens once granted; do not open public registration during private testing. See Supabase RLS and MFA documentation: https://supabase.com/docs/guides/database/postgres/row-level-security and https://supabase.com/docs/guides/auth/auth-mfa .

## Safe pause

Set WORKSPACE_MODE=demo and redeploy to stop app workspace/mfa actions. To pause direct creation and team-changing RPCs too, in the SQL Editor for the dedicated project revoke EXECUTE on the following functions from authenticated, leaving rows intact:

```sql
revoke execute on function public.sitovela_create_workspace(text),public.sitovela_create_website(uuid,uuid,text,text),public.sitovela_invite_member(uuid,text,text,text),public.sitovela_accept_invitation(text),public.sitovela_manage_member(uuid,uuid,text),public.sitovela_revoke_invitation(uuid,uuid) from authenticated;
```

This does not revoke authorized reads. Do not drop tables or reapply V0.10 after this migration. Resume by reviewing and reapplying V0.11 migration, then verifying grants. No data deletion as part of normal rollback.

## Evidence and limits

`npm run test:database` runs both the standalone V0.10 and V0.11 PostgreSQL fixtures, checking earlier behavior, retained rows, invitation/email/role restrictions, MFA authorization, seat caps, downgrades, immediate revocation, private grants and migration rerun. `npm run test:auth-live` uses a local fictional provider, actual Supabase SDK/cookies and actual local PostgreSQL for Auth/REST simulations. Do not use the test setup key/code or fictional provider in production. No hosted Supabase/Vercel project or real authenticator app was accessed. Real TOTP enrollment, challenge, JWT claims, provider rate limits, email delivery, downgrade and tenant isolation must be tested with controlled hosted accounts, and an independent security audit/load/concurrency testing remain pending before commercial release.


**V0.12 update:** The scoped super-administrator console is now available separately after operator bootstrap and ADMIN_MODE=live, and requires AAL2. Founder can assign development plans via the audited console without editing SQL. Support still has no cross-tenant access. Ordinary tenant RLS is unchanged. Follow [ADMIN.md](ADMIN.md); the rollback section here applies only to V0.11 customer operations.
