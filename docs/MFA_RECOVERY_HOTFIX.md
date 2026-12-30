# SitoVela V0.61 — MFA password recovery hotfix

30 December 2026. Requires V0.60.

## Install

1. Extract the update ZIP to a temporary directory. Overlay the extracted files at the **root** of the existing SitoVela repository, replacing matching files. The directories `src`, `tests`, `scripts`, and `docs` must merge into the existing directories. Do not upload the ZIP or create a nested `src/src` directory.
2. Commit and push to `main`, or upload the changed files via the existing GitHub workflow. Wait for the Vercel production deployment to become Ready.
3. Open `https://sitovela.vercel.app/api/health`. Expect `version: "0.61"`; commercial launch remains disabled. No SQL, Supabase settings, SMTP changes, new secrets, or Vercel environment variable changes are required. The validation catalogue/schema remains V0.60 intentionally; rerun affected hosted scenarios under the new deployment identity.

## Recover the existing account

1. Open `https://sitovela.vercel.app/en/forgot-password` (or `/it/forgot-password`). Enter the existing customer email. Request a **fresh** recovery code.
2. Open the reset form. Enter the email address, latest six-digit email recovery code, **current six-digit authenticator code** (if MFA enabled), and the new password twice. The authenticator code is from the already-enrolled app, not the email. Leave the authenticator field blank if the account has never enrolled MFA.
3. Submit before the current authenticator code expires. After success, sign in with the new password. Verify the existing workspace/website and authenticator enrollment remain intact; old password must fail.
4. If the authenticator code is wrong, absent or expired, request a new email recovery code before retrying: OTP verification consumes that code. Do not disable/delete MFA or recreate the user. If the authenticator itself is lost, secure account-owner recovery is a separate procedure; this fix requires possession of an enrolled TOTP factor. The SitoVela enrolment UI supports one verified TOTP factor; other factor types/external enrolments are not implemented by this hotfix.

## Cause and design

Supabase logged `PUT /auth/v1/user` 401 `insufficient_aal` after successful recovery OTP verification. The existing recovery implementation verified email at AAL1 and attempted the password update without verifying MFA. V0.61 uses provider-validated factors and verifies TOTP on the request-only client, checks the elevated AAL2 session, and then updates the password. No browser session is issued from recovery. On failure it attempts local temporary session revocation; on success it attempts global refresh-token revocation and clears browser cookies. Access tokens may remain valid until expiry. Provider rate limits remain in force.

Reference: https://supabase.com/docs/reference/javascript/auth-mfa-challengeandverify and https://supabase.com/docs/reference/javascript/auth-mfa-getauthenticatorassurancelevel.
