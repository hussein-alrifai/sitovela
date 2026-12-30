# V0.09 — Authentication and account management

## Start with preview mode
The default `AUTH_MODE=demo` is read-only. Visit Account in the navigation, then explore sign in, register, verify email, forgot password, and reset password. Unauthenticated Account routes redirect to the localized login page. No demo user, fake session or credentials submission exists. No new SQL migration is required: identity is managed by Supabase Auth. V0.08 lead intake remains separate and can stay in demo mode.

## Enable only for a protected test deployment
Before collecting real account data, review the actual privacy notice, verification behavior, rate limits, delivery and account retention/deletion. Protect your deployment; noindex is not a security barrier. This is not a public launch.

1. Use the dedicated SitoVela test Supabase project (the same project as V0.08 if you chose to configure it), not your other applications. In Authentication, enable email/password sign-up. Enable **Confirm email**. Set OTP length to six digits and a short, appropriate expiry. Set the minimum password length to at least 12, compatible with the application policy. Disable unrelated sign-in providers for this milestone. Configure your test app's exact HTTPS Site URL and allow-listed origin; avoid broad wildcard redirect allowlists.
2. In Authentication → Email Templates, replace the **Confirm signup** body with the contents of `supabase/auth-templates/confirm-signup.html`, subject “SitoVela — Verifica email / Confirm email”. Replace **Reset password** with `supabase/auth-templates/reset-password.html`, subject “SitoVela — Recupero password / Password recovery”. The code placeholder is `{{ .Token }}`. These are bilingual, code-only emails: do not use a clickable confirmation or password-reset link for this flow. A visitor enters their email and the latest six-digit code in the appropriate form.
3. For email delivery beyond a restricted Supabase test, configure and verify a custom SMTP provider in Supabase Auth using your verified sender/domain. Supabase's built-in email service has restricted recipients and limited sends; configure a test email under your control. Resend can be used as the SMTP provider separately from the V0.08 notification API key. Do not commit provider credentials.
4. In Vercel environment settings for the protected test deployment add:

| Variable | Value |
|---|---|
| SUPABASE_URL | HTTPS Supabase project origin |
| SUPABASE_PUBLISHABLE_KEY | Project publishable key (legacy anon JWT supported); **never** service_role or secret key |
| AUTH_ALLOWED_ORIGIN | Exact approved HTTPS deployment origin |
| AUTH_PRIVACY_URL | Reviewed HTTPS privacy notice covering account data |
| AUTH_EMAIL_CONFIRMATION_READY | true only after enabling Confirm email and the two OTP email templates |
| AUTH_MODE | live (set last) |

Redeploy. Incomplete settings fail closed. Default is demo with no account provider calls. No NEXT_PUBLIC_* key, service role key or Resend key is required for this authentication implementation. Auth uses the publishable key from the server; it does not depend on the V0.08 service_role variable.

5. Test using an address you control: register, check confirmation email, attempt login before verification (must fail), then verify via the code. Account opens only after the provider confirms the identity. Edit name/business, reload, switch language and sign out. Verify account redirects after sign-out. Request recovery, enter code and new password, check old password fails and new password succeeds. In Supabase Auth Users confirm the registered and confirmed user. If sign-up returns an immediately active session, the app rejects that flow: fix Confirm email before testing again. A configuration acknowledgement cannot independently prove provider settings; check in the provider dashboard.
6. If anything is unavailable, disable auth by setting AUTH_MODE=demo and redeploy. Do not delete the Auth users or previous lead records in routine rollback. Only remove the specific invented test users as needed.

## Scope and safeguards
- Server API accepts bounded JSON with validated data and exact origin, using same-site HttpOnly session cookies (Secure on hosted HTTPS); tokens never go into client-side localStorage or URL parameters. Provider Auth owns passwords and OTPs. Browser sends credentials only to the same-origin HTTPS server. The account proxy refreshes session cookies, and protected page and profile mutation independently call `getUser()` and require verified email. Anonymous or forged sessions receive no account data. No service-role credentials or app-managed password hashes.
- Supabase Auth is configured with email verification, password recovery OTP and provider rate limits. Registration, resend and recovery request use neutral messages for eligible addresses, not confirmation of account existence or mail delivery. Login does not distinguish an absent user from wrong credentials or unconfirmed email. Code errors are generic. New passwords require at least 12 characters with maximum 72 UTF-8 bytes; confirmation must match.
- Password recovery verifies a fresh recovery code using a request-only client, requires and verifies the current authenticator code at AAL2 for accounts with enrolled TOTP MFA, changes the password, attempts to revoke all refresh sessions and clears browser cookies. If revocation cannot be confirmed the UI says so. Ordinary sign-out targets only the current session; local cookies are cleared even if remote revocation fails. Access tokens already issued may remain valid until expiry. Direct account email editing is not included.
- Name and business are ordinary editable Auth user metadata, never trusted as role, membership or business verification. Email is read-only. No organization or business workspace is automatically provisioned by Auth. V0.10 adds optional explicit owner-only workspace creation (see TENANTS.md); team membership, subscriptions and administrator roles remain future milestones. Verified email is not legal business-identity verification.
- Supabase provider rate limiting is not a complete anti-abuse strategy. The server proxy may share an IP quota, and public Auth APIs must also be protected before launch. Configure and test provider rate limits, CAPTCHA/bot protection, WAF, monitoring, email delivery, session policies, privileged MFA and data-retention procedures before opening registration publicly. Privacy acknowledgement is not a final consent record; legal/retention functionality is scheduled separately.
- Test suites include preview flows, request validation, and an isolated localhost mock provider that exercises the actual SDK/cookies and profile/recovery endpoints. No actual hosted Supabase account or real email delivery has been tested. The mock provider is test code only; it is not included in the running application's authentication path.

## References
- https://supabase.com/docs/guides/auth/server-side/creating-a-client
- https://supabase.com/docs/reference/javascript/auth-verifyotp
- https://supabase.com/docs/guides/auth/auth-email-templates
- https://supabase.com/docs/guides/auth/auth-smtp
- https://supabase.com/docs/guides/auth/rate-limits

V0.11 adds optional TOTP authenticator setup and verification inside Account, required for sensitive team controls and AAL2 business-administrator draft creation. See [ACCESS.md](ACCESS.md).
