# V0.52 development security review

Scope: additive release tables, new routes/API, public aggregate views and existing regression. This is a local engineering review, not penetration testing or independent certification.

| Threat | Control tested locally | Residual risk / hosted validation |
|---|---|---|
| Cross-tenant record access | Auth identity derived server-side, private tables locked and RLS enabled, scoped RPCs, owner-only site export | Provider configuration and all previous routes need independent deployed review |
| Privileged founder mutations | Existing platform role plus AAL2, guarded state transitions, revisioned acknowledgement and traceable events | Review founder role provisioning, session expiry, operational separation and audit retention |
| Cross-origin/request injection | Exact allowed origin, bounded request bodies, strict schemas, scoped RPC calls, no-store responses | Actual domain/alias configuration and malicious traffic/load testing |
| Privacy data export | Caller identity only, owner-scoped site document, step-up, private JSON attachment | Limited export not a full GDPR portability process; local downloaded file remains sensitive |
| Shared-data destruction | Deliberate user erasure request, manual review, Auth existence guard, no destructive UI | Real provider/DB/Storage deletion and preservation handled by approved manual procedure |
| Public view counting | Global and per-site opt-in plus browser preference, current revision, origin, repeatable capped aggregate | Direct API clients can spoof views; no unique visitor guarantee; provider logs separate |
| Public checkout abuse | Existing test-only and guarded order/stock operations | Rate limits are not adequate production abuse/bot protection; no real funds |
| Browser injection / frame abuse | Baseline CSP blocks embedding, objects and third-party base/form targets; existing React text rendering | CSP is deliberately not a complete restrictive script policy; independently review XSS, dependency and uploads |
| Recovery | Local PGlite backup/isolated restore with fictional records | Verify actual Supabase database/Storage backup and recovery; no real provider data recovered |

All private app tables are denied direct app-role access by the verification query. Application feature flags do not revoke direct database RPC grants. The database functions enforce their own caller, role and MFA rules. A permission/schema boolean is not a comprehensive vulnerability assessment. Public publication is intentional and must contain only approved test content. Noindex is not a security boundary. Do not store secrets in pilot or release records. No actual commercial, legal, tax, Stripe, Vercel or Supabase authorization is claimed.
