# Privacy operations / Gestione privacy (development draft)

This is an operator procedure, not a legal opinion, DPA, final privacy notice or proof of compliance. The controller's verified identity, contact, purposes, legal bases, processor arrangements, transfers, retention and rights procedure need review before a real pilot or commercial use. Use fictional records in development only.

## Data map / Mappa dati

| Area | Records and scope | Handling to review before launch |
|---|---|---|
| Supabase Auth | account email, verified identity, password handled by provider, MFA and sessions | account lifecycle, identity confirmation, revoke access, provider token/session expiration |
| Private database | profile, tenants/membership, drafts/snapshots, leads, CRM, appointments, orders, stock, support, invoices/drafts, plan/domain/usage records | inspect each relationship, restrict by role, establish purpose/legal basis, retention and deletion or anonymization |
| Private Storage | normalized media objects, scoped path/checksum and references | separate backup/restore, delete only with reference and ownership review |
| Public site | opted-in publication, booking/catalogue/menu/blog, approximate daily counts | test fictional content, withdraw publication and review cached/public copies; no secret customer data |
| Release centre | versioned terms receipt, privacy request and response, pilot invitation/email/feedback and audit/events | protect identities, establish retention and purge process, tell pilot what is recorded |
| Vercel/provider logs | operational request metadata and provider-specific logs under separate controls | actual retention, region, access and provider contracts |
| Optional Stripe or email providers | sandbox payment/account references, authentication email, optional enquiry notification | review actual provider config, processors, deletion and retention; no real payment or outbound campaigns in this release |

Retention schedules are not fixed by this draft. Define and document approved schedules separately, including backup expiry, legal holds and release-audit retention; evidence status must not imply a legal review that has not happened. Avoid collecting extra information in free-text fields. Never include a password, token, card data, identity document, medical data or real third-party information in a test ticket or feedback.

## Requests / Richieste

Customer can submit access, rectification, erasure, restriction, portability, objection or other. A direct monitored contact must also be available for users unable to sign in. A submitted request may be cancelled; a founder with AAL2 may start review, request action, record completed or decline with an explanation. The database refuses duplicate open requests of the same kind for an individual. There is no automatic deadline notification; operators should track receipt and applicable response deadlines through an approved process.

- Authenticate requester appropriately; avoid excessive identity proof. Establish scope and distinguish individual and business roles.
- Record receipt/next step in the scoped queue. Review shared tenant records and third-party rights before disclosing anything.
- Account export is limited to the caller's account/profile, relevant memberships, legal and request/pilot records; owner-only site export includes current draft/snapshot and media metadata. It is not complete rights fulfilment, complete site portability, a Storage download, or a full CRM/financial dump. If a download is too large or excludes requested data, handle it through an approved secure manual export. Treat downloaded JSON as confidential, don't send it in an unprotected email.
- For correction/restriction/objection, establish scope and apply authorized provider/record actions only after review. Record the actual result.
- For erasure, identify owned/shared workspaces, memberships, founder/admin roles, uploaded objects and public snapshots; assess what must be transferred, unpublished, removed, anonymized or retained. Check orders, invoices, CRM, support, provider records and backups. Obtain an authorized operational plan and verify the backup/recovery arrangement; never run blanket deletes against shared records. If access needs revocation, handle provider sessions and token expiry. Provider-owned Storage objects may require separate handling before user deletion. Execute only approved targeted actions with appropriate authorization in the actual provider dashboard. No automatic destructive operation is provided. Record completion only when the verified request has actually been handled, and explain any retained data/limitations. The SQL refuses to record erasure completed while the associated Auth identity exists; absence of an Auth row alone does not establish that all rights were fulfilled. A declined request must have a documented reason. Never delete the only founder identity.
- Use access-controlled communication outside the application where necessary. Document result and any outstanding action. Do not place confidential documents in the release evidence field.

GDPR rights and response procedures must be reviewed against the applicable text and actual role/purpose of processing: https://eur-lex.europa.eu/eli/reg/2016/679/oj .

## Optional analytics / Statistiche facoltative

Site owner and global mode are prerequisites; statistics are still off until a visitor chooses Allow. Equal allow/decline options, same control for withdrawal, site-specific revisioned local preference, no unique identifier. No marketing/tracking scripts. The aggregate endpoint rejects the old request shape and requires the current revision; a direct caller could forge an aggregate request, so metrics are not verified visitor consent records or accurate traffic. Provider logs are separate. On a new revision the browser asks again. Review the real deployment and published notices before enabling for real visitors. No assurance of compliance is implied by these controls alone.
