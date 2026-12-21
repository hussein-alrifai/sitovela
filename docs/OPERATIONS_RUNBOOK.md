# Development operations and recovery / Operazioni e ripristino

## Keep the preview private
The canonical Vercel alias is https://sitovela.vercel.app; no purchased domain is needed. Use Vercel's deployment protection with coverage of the canonical alias and other relevant deployment URLs; verify from a signed-out browser. If protection covering those URLs is unavailable on your plan, use local development or an appropriately protected environment instead of opening the preview. Supabase public site RPCs intentionally expose published content; do not put real personal or confidential data in any test site. Review provider signup and API configuration. A pilot invitation authorizes participation/feedback only; it is not a platform-wide allowlist, hosting access, entitlement or paid account. Remove hosting access separately when revoking pilot access. https://vercel.com/docs/deployment-protection

## Backup and recovery exercise
The local database fixture creates a fictional site, privacy and pilot records and exercises a gzip PGlite dump/restore into a fresh isolated database. It rechecks data and permission boundaries. This is not a hosted Supabase restore or proof of recoverability for binary media. Hosted database backup does not restore Storage object binaries; use an authorized, separate object backup and validate references. See https://supabase.com/docs/guides/platform/backups .

Before migration or genuine pilot:
1. Inventory schema/migration versions, database size, bucket/object list, Auth settings, deployment version and feature flags. Record secrets only in a dedicated credential manager, never in release evidence or Git.
2. Use the provider's authorized database backup/export mechanism and separately copy required Storage binaries to access-controlled backup storage. Check backup age, status, checksum/manifest where available and encryption/access. Set retention and recovery objectives with actual business owners.
3. Restore a backup to a separate non-production project or suitable isolated instance, not over the active project. Disable emails/payment callbacks, webhooks and publication. Recreate required test configuration and restore media into the appropriate private bucket, verifying metadata/checksum/references. Never paste secrets into the issue log.
4. Verify account and workspace access from two fictional identities, MFA, former member denial; restore a published draft/preview; compare selected order/booking/request records and private table/RPC verifier; check object access/nonpublic objects; repeat relevant browser scenarios.
5. Record timestamp, source backup, target isolation, results, recovery duration, missing data and remediation (not keys/data). Do not mark backup evidence recorded until a real hosted recovery exercise passes.
6. For incident, stop the affected feature using flags, protect/close preview, preserve authorized minimal diagnostic evidence, rotate compromised credentials, investigate with provider logs. Review applicable notification obligations with qualified advice. Restore only after verification, then retest before reopening.

Rollback: disable RELEASE_MODE, plus analytics/checkout/publishing if implicated. Keep migration and records; do not drop tables in routine code rollback. Returning to V0.44 means disabling old aggregate analytics first.

## Pilot protocol
No public promotion. Invite a small group of approved testers after privacy review, using fictional business data. Verify actual email confirmation/recovery and access restrictions; individually share the protected URL. Test both languages and phones. Assign test roles and goals: builder draft→publication and rollback, role permissions, plan quotas, booking conflict, test order/coupon/stock, menu QR, blog, support, privacy export/requests, invite expiry/revocation. No actual payments, deliveries, health information or customer details. Capture usability issues, accessibility barriers and failures via pilot feedback. Fix blockers, reproduce and retest (including previous features), confirm outstanding issues with tester. The app allows severity and founder response; it does not calculate statistical satisfaction or send automated emails. Revoke hosting and pilot participation when finished; decide disposition of test records under the approved retention policy.

## Launch evidence: 10 required areas
| Area | Expected external evidence |
|---|---|
| Legal | Actual controller/data protection information, customer contract/cancellation, processor terms and Italian legal review |
| Privacy | Data inventory, purposes/retention, request/erasure exercise and actual notices/preferences |
| Security | Independent review of deployed platform, tenant isolation, Auth/MFA, platform roles, secrets, abuse protection and remediation |
| Accessibility | Keyboard, screen reader, contrast, zoom/mobile and both languages, manual plus automated review |
| Performance | Hosted cold/warm/mobile and realistic load, measured budgets and remediation |
| Backup | Successful isolated hosted database and Storage restore, agreed recovery procedure |
| Hosting | Authorized commercial hosting configuration, protection/stage controls, origin/DNS/TLS and operational monitoring |
| Payments | Provider account eligible for actual model, sandbox checkout/webhook/recovery and pricing/tax/refund policy review; no live payment switch in this version |
| Pilot | Completed tests with real approved participants using fictional data; blockers fixed and retested |
| Tax | Actual Italian business, VAT/invoicing and applicable transaction model reviewed with qualified professional |

A recorded check is a founder's evidence record, not an external attestation. Do not open V1.0 based only on 10/10 recorded.
