# SitoVela — Founder's functional validation handbook
**Version 0.60 • 21 December 2026 • Owner: Hussein AlRifai**

Current canonical application: https://sitovela.vercel.app  
Purpose: independently test the real deployment, discover bugs, and make an evidence-based decision before admitting customers. This handbook is the test plan, not a certificate. No real sales, card payments, payouts, fiscal invoices or public beta are authorized by this release. Follow the V0.60 Installation guide first.

## 1. My testing plan

Do not try to finish every check in a single evening. Test like a customer, then like an owner, then like an unauthorized user. A page that looks attractive but loses a saved edit, leaks another customer's data or charges the wrong amount is a failed product.

| Session | Approximate hands-on time | Priority |
|---|---:|---|
| A — installation, protection, configuration | 30–60 min | Must finish before live testing |
| B — public website, both languages, prices | 30–45 min | First customer impression |
| C — accounts, security and two unrelated businesses | 60–90 min | Stop for any security failure |
| D — structured builder, publication and media | 60–90 min | Core value |
| E — operations and commerce | 90–150 min | Business workflows |
| F — privacy, support, pilot | 45–75 min | Before any external pilot |
| G — Stripe sandbox and domain | Separate session(s) | Deferred until provider setup |
| H — accessibility, recovery, independent reviews | Multiple sessions/days | Before launch |

Timings are rough founder estimates, not guarantees. A limited internal dry-run is possible earlier; external pilot requires real protection, verified email and appropriate reviewed privacy arrangements. The final review requires additional independent evidence.

### 1.1 Test accounts and fictional data

Use separate browser profiles rather than multiple tabs with shared cookies. Keep founder profile (F), customer A, customer B and member M separate. Use only mailboxes you control/are authorized to use, with verified delivery. Do not register strangers' addresses or use real customer data.

| Identity | Fictional business | Purpose |
|---|---|---|
| F — existing founder | Existing founder account | Admin + MFA, configuration, review |
| A — customer | QA-A Demo Studio | Own workspace/projects; Professional then Business test plan |
| B — unrelated customer | QA-B Other Studio | Verify tenant isolation and access denial |
| M — controlled member | QA Member | Invite, role, revoke |
| G — guest | Not signed in | Public website, booking, test guest order |

Test content: site name "QA-A Demo Studio"; site page heading "QA revision 1"; next heading "QA revision 2"; fictional contact "QA Sample Contact"; product "QA Sample Product", SKU "QA-001", EUR 10.00, stock 8; coupon QA10, 10%, future expiry and a small use limit; fictional appointment "QA appointment" in a future available slot; menu "QA sample dish" EUR 8, both IT/EN; blog "QA article one". Upload a harmless image you own (small JPEG/PNG/WebP e.g. under 1 MB). Do not use any real address, financial number, photo of a person without consent, or real tracking number. Use a fresh code/SKU if repeating. Record exact IDs/references privately. Do not paste credentials, names of real people, emails, tokens, secrets, invoices or real personal data in QA notes.

### 1.2 How I record results

Open https://sitovela.vercel.app/en/admin/qa (Italian: /it/admin/qa) as founder and verify MFA. If denied, open Account → verify authenticator → Administration. The screen has 41 cases, grouped by feature and searchable by case ID. Use the case IDs in each heading below.

For each check: select the case; choose Local or Hosted; choose Pass, Fail or Blocked; record short evidence (5–800 characters); save; confirm latest result and history. Untested means no saved attempt. Use **Hosted only when actually testing the actual identified deploy**. Example:
- PASS — "V0.60, Chrome desktop and iPhone Safari; /en/pricing annual Professional €390 and selected extras preserved; 21 Dec; evidence QA-B02."
- FAIL — "Actual: B can open A's draft URL; expected denial. Stopped testing; issue SV-001."
- BLOCKED — "No configured SMTP yet; verification OTP not received; registration remains closed."
Each retest appends an attempt; a newer failure or blocker replaces a previous pass for that case/scope. Keep earlier attempts. JSON Export includes latest case-level results and up to 60 recent attempts; prior 20 builds can be exported separately. Full history remains in the private QA table but JSON exports are not full backups. Evidence is manual and can be recorded by the authorized founder; it is not an independent testing attestation.

The build identity uses the Vercel Git commit and deployment ID together. **Every redeployment starts a new hosted evidence set**. Even the same SHA with different environment settings must be retested. Keep archived evidence and refer to specific earlier tests if comparing configuration phases; do not copy old passes blindly. The final stable deploy must have its own genuine evidence. Cases requiring a transition between deployments (pause settings/isolated restore) should include references to both actual runs and their outcome, plus confirmation of state on final deployed build.

If a test fails: don't repeat destructive writes indiscriminately; note time/timezone, version/build ID, browser, exact route, steps, expected/actual, sanitized screenshot, HTTP error and request reference where shown. Never copy Authorization/Cookie headers or entire network payloads into a chat. For wrong access, secret exposure, data loss or unexpected money movement, stop testing, restrict access, preserve evidence and investigate immediately; no public pilot.

## 2. Stage A — deployment and configuration

### DEP01 — Build and HTTP health
1. Vercel → Deployments → latest deployment → Build logs. Verify intended commit, root package version sitovela@0.0.60, npm ci and npm run build successful and Ready state.
2. With authorized access, open /api/health. Expect status ok, version 0.60, commercialLaunch false.
3. Open /it and /en. Chrome DevTools → Network → reload; select document → Response Headers. Check noindex (X-Robots-Tag and/or preview meta), X-Content-Type-Options nosniff, CSP frame-ancestors 'none'. Use installation guide's read-only smoke runner if possible. Verify /robots.txt says Disallow: /.
**Pass:** correct version, both homes load, no unexpected error or redirect and preview/security headers present. **Fail:** stale build/cached alias, wrong version or HTTP error; verify Vercel alias, commit and deployment log. Smoke is a route/status test, not proof of auth or renderer behavior.

### DEP02 — Deployment protection
1. Without Vercel authentication or bypass cookies, open canonical /it and /en, a unique current/old test deployment URL, /api/health, /en/account, /en/admin/qa and the exact published QA site URL after BUILD05. Repeat from another device/network. Check Settings → Deployment Protection covers intended aliases and any older deployments containing live app features.
2. Check Supabase allows only deliberate authorized test account creation; remember app protection does not restrict direct Supabase public endpoints. All publicly resolved snapshot content must be fictional.
**Pass:** unauthorized hosted access prevented (a generic app login is not hosting protection), no real data on public RPCs. Existing approved testers can access. **Fail:** restrict Vercel access; if your plan cannot protect the production alias, use isolated protected development or local testing. Verify protection independently of app login.

### DEP03 — Migration and grants
1. Run V0.60 verification SQL exactly as the installation guide says. Expect one row: 2 private_tables; 2 scoped_rpcs; 41 qa_cases; all boolean columns true.
2. Check known V0.52 workspace, previously saved test site, any previous support/booking records still present. Do not edit them merely for comparison.
**Pass:** all verifier columns and preserved old records. **Fail:** stop, keep project intact; capture query/error, do not disable RLS or rerun older SQL at random.

### DEP04 — Diagnostics and pause controls
1. Open founder QA centre and review deployment diagnostics. Configured is a configuration check, not provider proof; email/hosting unknown must be tested separately. No production Stripe secrets.
2. In protected deployment set REGISTRATION_MODE=closed, PUBLIC_TEST_ACTIONS=paused and disable Supabase provider signup. Redeploy. In guest profile open /en/register and try new registration; button unavailable. Existing verified customer can log in, open old records and use private workspaces. Published guest booking/test checkout controls unavailable, ordinary published catalogue remains, aggregate views not counted. Do not disable existing accounts.
3. For deliberate protected test of signup and public actions, re-enable app/provider signup and public actions as needed, and set PUBLIC_BOOKING_MODE=test / PUBLIC_CHECKOUT_MODE=test / ANALYTICS_MODE=aggregate only for controlled tests. Retest using appropriate sites. Reclose after the exercise; archive phase evidence and validate the final configuration.
**Pass:** both pause and permitted operation observed across deployments, no loss; configuration actually matches intended use. No inference that pause gates revoke DB grants or disable external webhooks. **Fail:** keep hosting protected and provider signup closed, inspect flag spelling and redeploy.

## 3. Stage B — public website

### PUB01 — Navigation, languages, design
- Desktop Chrome and iPhone Safari: start at /it. Open Services, Solutions, How it works, Templates, Pricing, Contact, About, The project plus legal/footer links. Switch English and repeat at /en. Check root default Italian in a fresh browser, language switch preserves current page/query, mobile menu opens/closes, links lead to proper locale. Test both Light and Dark plus system setting; reload; test keyboard navigation and a wrong path /en/qa-nonexistent.
- Verify headings/translations, clean typography, image visibility, no horizontal overflow at 320/390 px, working browser back/forward. Check localised 404 instead of blank/crash. No decorative filler, broken controls or mixed language.
**Pass:** pages correct and responsive. **Fail:** record exact URL/viewport/theme and screenshot.

### PUB02 — Pricing
Open /en/pricing and /it/pricing. Compare original approved monthly / annual / managed setup fees:
| Essential | Professional | Business |
|---:|---:|---:|
| €19 / €190 / €149 | €39 / €390 / €299 | €69 / €690 / €499 |

Self-service setup €0. Select Professional, annual, managed, two extra page setups (€39 each), one language setup (€59), two storage blocks (€5 each/month), one extra team member (€5/month), content management (€49/month). Expected annual base €390, monthly extras €64, one-time €436 (€299+78+59), first twelve months €1,594, subsequent twelve months €1,158. Custom development stays unpriced, never silently zero. These are estimates excluding taxes/external fees/unknown work. Switch language, copy estimate link, open independently, then open Contact from estimate. Test Reset; deliberately malformed query should clamp/ignore invalid input. No actual charge, plan assignment or purchase.
**Pass:** figures and chosen extras preserved. **Fail:** note exact input/URL and actual total. Wrong price is a launch blocker.

### PUB03 — Templates
Open /en/templates. View each demo: Studio, Tavola, Frame, Forma, Atelier, Terra, Forge, Pulse. Filter by industry, search, clear filters. Open each detail, check mobile/tablet/desktop preview where offered, template-specific sample content and label. Select "use" or pricing action and confirm template ID/preselected plan carry to Pricing. Switch language then return.
**Pass:** all eight work and are clearly illustrative; no real businesses falsely represented. **Fail:** record demo ID and action.

### PUB04 — Contact / quotations
With demo intake, send a fictional form submission, check clear demo behavior (no persistence/email promise); check invalid fields, required acknowledgement, and estimate handoff. For **live** authorized test after reviewed privacy/lead config, set LEAD_INTAKE_MODE=live; use a controlled email, submit one QA quotation. Sign in as founder → Administration → leads; confirm exact request and calculated estimate. Retry same request only through normal UI/recovery; duplicate click shouldn't create duplicate records from identical submission. B must not see the founder lead queue. If optional Resend notification configured, check actual founder inbox and provider logs; no email guarantee if not configured.
**Pass:** receipt matches mode and actual saved live entry where required, no duplicate; demo alone is not a pass for live intake. **Blocked:** missing configuration. **Fail:** missing lead, privacy/tenant leak or wrong amount.

## 4. Stage C — authentication, MFA and tenant boundaries

### Important before starting: SMTP and Auth
Supabase's built-in sending service is a restricted test service (current official guidance: team-member recipients and a very low project-wide email quota, currently 2/hour). It is not a production mail solution. You previously did not have a dedicated domain/SMTP and could not edit templates. Do not assume that is fixed unless you have actually confirmed it. In Supabase Authentication verify Email provider, Confirm email enabled, password length ≥12, six-digit OTP and short expiry. Site URL = https://sitovela.vercel.app; narrowly scoped allowed redirect URLs for your actual protected environment. Confirm signup template and Reset password template must send the six-digit {{ .Token }} (templates bundled in supabase/auth-templates/confirm-signup.html and reset-password.html). Configure appropriately verified SMTP/sender in Auth if templates or delivery are restricted. Verify sender and provider limits; never share credentials. Once genuine delivery is tested, use AUTH_EMAIL_CONFIRMATION_READY=true with AUTH_MODE=live and reviewed origin/privacy variables. For that initial authorized readiness probe, verify template delivery via supported provider testing in an isolated test environment; if setup is incomplete do not fake readiness. Existing already verified accounts may still allow restricted testing when live Auth is correctly configured, but don't declare registration or recovery functional.
If registration/recovery code fails to arrive, mark AUTH01/AUTH03 blocked, keep signup closed, inspect provider Auth logs + email delivery/rate limits. Never turn off Confirm email simply to claim a pass. Do not give strangers Supabase team access merely for email delivery.

### AUTH01 — Registration + confirmation
On protected deployment with approved signup open, register A in fresh profile at /en/register: name QA Customer A, business QA-A Demo Studio, controlled mailbox, unique ≥12-character password, correct confirmation, read notice and acknowledge. Expected redirect to /en/verify-email; no signed-in Account yet. In separate tab attempt login before OTP; denied. Read newest actual email, verify code in form; Account opens, Auth Users shows verified email and expected identity. Repeat B with another eligible controlled mailbox (and member later).
**Pass:** delivered code required and verified, no session before confirmation. **Fail/blocked:** no OTP, link-only incompatible email, rate limit, unverified login succeeds; stop public signup.

### AUTH02 — Login, wrong credentials and logout
Use an incorrect password for A, then unknown controlled test address; expected generic result, no account existence disclosure. Try one wrong/expired OTP in verification flow, respecting provider limits. Sign in correctly, edit name/business on Account, reload and verify persistence. Switch IT/EN; sign out; open /en/account and /en/workspace via URL and browser Back. No private content after reload (signed-out redirect). In DevTools Application, ensure session not in localStorage or URL; HttpOnly protected cookies rather than client-readable access token. Do not inspect/share cookie values.
**Pass:** verified sign-in, generic errors, profile saved and private route denied when signed out. **Fail:** public session/data exposure; stop pilot.

### AUTH03 — Password recovery and sessions
Only use disposable authorized technical test account, not founder. Open /en/forgot-password, request recovery, get newest six-digit code, open reset form, choose new ≥12-character password. Old password must fail, new works. Open old signed-in browser separately to observe session behavior after reset; reload when old token expires. App attempts refresh-session revocation and explicitly reports when revocation couldn't be confirmed; valid already-issued access token may persist until expiry. Verify actual provider session policy and record unexpected behavior. Recovery must not leak whether email exists, and no mail is promised without genuine proof.
**Pass:** actual recovery and expected session handling confirmed. **Blocked:** SMTP/OTP unavailable; not a pass. **Fail:** wrong account change, recovery bypass or exposed tokens.

### AUTH04 — MFA and founder boundary
Use founder F: sign in with password only and open /en/admin, /en/admin/qa, /en/admin/release, /en/admin/operations. Expect step-up not administrative data. Account → Set up or verify authenticator; enroll TOTP with your own authenticator if necessary; store recovery arrangements securely; never copy seed to evidence. Enter valid latest six-digit authenticator code. Reopen admin and QA. In B's separate normal account (including after MFA), navigate exact same URLs; deny/not found. Sensitive mutation requires verified assurance/appropriate role. Try wrong TOTP once; should fail.
**Pass:** correct capability, role and MFA; B cannot see anything private. **Fail:** stop immediately if B or password-only F sees sensitive data.

### TEN01 — Two unrelated workspaces
A → Account → Create workspace "QA-A Demo Studio" → Customer workspace → create fictional site. B → separately create "QA-B Other Studio". Copy A's exact private editor URL and paste into B (not the published URL). Try private workspace, operations and growth access to A; B's project lists must contain only B or deliberately invited workspaces. Compare A vs B separate drafts, contact records, support, media; B should never be able to edit A using a copied URL. Public published snapshots intentionally visible if published; drafts not visible.
**Pass:** strong isolation. **Fail:** any cross-tenant read/write is a critical blocker; protect deployment and review actual RPC/RLS access. Use database automated tests for authorized direct API denials, never probe another person's real tenant.

### TEN02 — Team invite and revocation
Use A with Professional/Business test plan, verify owner MFA. Account → workspace/team controls → invite M's exact controlled verified email as editor. Copy code privately to M. In B (wrong recipient), attempt join using code; must fail. In M, accept, choose A workspace; editor sees/edit draft within allowed role, cannot publish/assign owner/platform admin or modify team as owner. A revokes invitation/member access. M reloads open editor; A workspace no longer available and mutation denied. Do not invite B into A just to test isolation.
**Pass:** recipient-bound invite and revocation work, owner remains intact. **Fail:** access persists, wrong recipient succeeds or elevated rights given.

### TEN03 — Plan limits and downgrade
Owner starts Essential (5 pages, 1 published language, 1 team seat), Professional 15/2/3, Business 30/5/5; separate caps incl three project development guard, one active published site, product 100 Business. In founder admin, or authorized Supabase operator using exact QA workspace UUID, change development plan for A only. See Access guide's guarded single-workspace update; never run unbounded update. To test Essential, try second site language or second team member; should reject. Upgrade to Professional, add second language and verify bookings/appropriate modules. Business enables commerce. Attempt downgrade with excess pages/languages/seats/active growth data; DB guard should deny incompatible changes. Restore suitable test plan without deleting records. Verify pricing page selection alone does not grant entitlement; Stripe test payments don't auto-assign paid plans.
**Pass:** resource/role guard and persisted records. **Fail:** cap bypass or destructive downgrade. Note manual plan assignments are internal tests not purchases.

## 5. Stage D — website builder

### BUILD01 — Initialize and switch templates
A → Customer workspace (/en/workspace) → create website, choose Forge or Pulse as a new project (others may be tested in another account). Open Design, inspect initial content and theme, Save draft. Change template on a separate fictional draft: existing content/branding preserved where supported, explicit "Use template theme" applies tokens. Switch platform locale; manually add English home only within plan. A demo illustration is not automatically published.
**Pass:** atomic creation and actual saved content after reload, existing site unaffected. **Fail:** missing draft or loss of content.

### BUILD02 — Edit, pages, sections, settings
Workspace → site → Design/Pages/Editor/settings. Set brand QA-A Demo Studio; modify colors, navigation, title/description. Add page with unique slug; on homepage change heading to QA revision 1, add a services/FAQ block, move it above/below another, edit CTA to safe internal page. Save; wait for success or autosave after inactivity; refresh. Preview desktop/tablet/mobile, switch language and check separate manual text. Try duplicate slug, unsafe URL or over-cap page, expect validation rather than corrupted data. Test removing a disposable section and protected default home.
**Pass:** saved revision, accurate preview, site remains valid. **Fail:** lost edit, broken navigation, unsafe content or exceeded caps.

### BUILD03 — Concurrent edits
Open same draft revision in two tabs in A. In first change heading to "QA first tab", save and wait for confirmation. Without refresh, edit heading in second "QA stale tab"; save. Expect explicit conflict/stale revision, no silent overwrite; retain/download unsaved content if offered, reload authoritative revision, decide which edit to apply.
**Pass:** stale mutation denied and first saved revision intact. **Fail:** silent data loss; critical product defect.

### BUILD04 — Media and private access
Open Media in editor, upload owned small JPEG/PNG/WebP. Expect ready thumbnail and asset reference; choose it in hero, add descriptive alt, save, reload. Try a harmless unsupported text file / oversized file (not malware) and expect refusal. Have B open A's precise unpublished image route/asset link from Network; deny while private. If A explicitly publishes a page referencing the asset, public rendering may expose only the referenced asset. Remove/restrict references before deleting; do not use actual customer files.
**Pass:** image renders, format/size validated, tenant access scoped. **Fail:** private asset leak, incorrect reference or store error. Check private bucket and service key in settings without revealing key.

### BUILD05 — Publication, rollback, unpublish
On a fictional valid draft with PUBLISH_MODE=live, save heading "QA revision 1", publish via editor. Copy the actual canonical URL /s/<site>/<lang>/<slug> provided by app and open in authorized guest profile. Confirm first snapshot. Edit draft to "QA revision 2" and save without publishing; published guest page stays first revision. Republish; guest now sees second. Rollback to prior snapshot, check first again. Unpublish; direct page and public tools not available on fresh request. Use only fictional content; cached downloads can't be recalled. Republish disposable QA-A site for following tests if needed.
**Pass:** isolation of draft and published versions, rollback, unpublish. **Fail:** private draft instantly public, rollback corrupts content or unpublish still serves on new request. Remember preview noindex and hosting protection.

## 6. Stage E — operations and commerce

Use A with Business development plan for full module coverage. Owner verify MFA. Main entry points /en/workspace/operations and /en/workspace/growth, or actual links from Workspace. Keep other tenants separate. Save test records and verify on reload; none are real transactions.

### OPS01 — Managed project workflow
Business Operations → Managed projects. Select QA site, request a fictional managed build with detailed QA note. As founder go /en/admin/operations, find request, transition requested → accepted → in progress → review → complete. Check A sees status updates. B cannot see A. Attempt obsolete transition through two founder tabs; reject or refresh. No real charge/contract.
**Pass:** accurate state and scoped visibility. **Fail:** invalid transitions or cross-tenant exposure.

### OPS02 — CRM
Operations → Contacts. Create QA Sample Contact (fictional fields; use only authorized mailbox if needed), add note "QA-only", edit name/phone/notes as appropriate; reload. Archive and verify absent from active list, archived status retained. B cannot find contact. This is not a marketing tool or real deletion.
**Pass:** recorded updates and archive. **Fail:** disappeared/incorrect record or access leak.

### OPS03 — Staff, slots, bookings
Operations → staff: create fictional staff profile; availability create a future slot using correct displayed timezone; verify non-overlap; attempt duplicate/overlap. Create booking in allowed slot; attempt conflicting booking, expect rejection. Enable site booking with PUBLIC_BOOKING_MODE=test and PUBLIC_TEST_ACTIONS=enabled, valid site published. Guest opens actual public booking URL via site, chooses offered future slot and submits fictional request. Staff/owner sees pending request, accepts once; compare appointment and request references, try another concurrent same-slot request; only valid accepted booking. Cancel appointment and verify availability/status. No automated emails guaranteed.
**Pass:** overlaps rejected, one confirmed record per valid reservation and cancellation works. **Fail:** double booking, wrong local time or data leak.

### OPS04 — Catalogue and stock
Operations → Products/catalogue: create QA-001, price EUR 10.00, stock via positive movement to 8. Attempt a stock movement larger than available negative amount; rejection. Enable catalogue on published QA site; view guest catalogue, check title/price/public status and absence of exact private stock/CRM. Update product description and reload; verify data reflects correct state. Do not reveal private SKU/metadata beyond designated public fields.
**Pass:** inventory calculation, invalid negative guard and restricted public output. **Fail:** negative quantity or leaked private fields.

### OPS05 — Fiscal drafts
Operations → fiscal profile; create fictitious test profile using permitted test values and not a real third-party tax identity. Create draft amount, review and export JSON. Edit profile afterwards; earlier draft snapshot must stay unchanged. Screen/export explicitly non-fiscal, no official invoice number, no tax computation/fiscal transmission. If validation requires genuine identity, do not invent legal data; use an isolated authorized fixture and mark blocked for actual cloud.
**Pass:** snapshot immutable and non-fiscal. **Fail:** incorrect snapshot or any claim of fiscal submission.

### COM01 — Cart + promotion
Commerce & growth → Promotions create QA10 10%, future expiry and small cap. Site catalogue active, QA-001 at EUR 10, stock 8. Enable test checkout (PUBLIC_CHECKOUT_MODE=test, public actions enabled, site enabled). Guest visits actual catalogue/checkout; select quantity 2, apply QA10, expected item subtotal EUR 20, discounted total EUR 18, no real funds. Attempt invalid/expired coupon and more than allowed stock. Choose test-only acknowledgement, submit once with fictional data, note order reference. Quantity not reserved until confirmation.
**Pass:** server re-quote and reference, no payment or external shipment. **Fail:** mismatched amount, real payment request or invalid order accepted.

### COM02 — Order fulfilment, stock and refund record
A → Growth → Orders, open QA test order. Confirm; inventory should go from 8 to 6. If cancelling confirmed order, restores 8; replay must not double restore. Separate new 2-item order confirm then ship/complete with fictional reference where supported; record a simulated refund once, requesting stock return if appropriate; one return restores 2, repeated refund denied. Reject an unconfirmed request stock-neutral. Note coupon uses and current stock after each transition, no real financial/carrier action. Check B cannot see order.
**Pass:** stock transitions, duplicate guard, scoped view. **Fail:** negative stock, repeated deduction/restore, unscoped order, money movement.

### COM03 — Menu and QR
Growth → Restaurant menu. Add QA sample dish, category, price EUR 8. As this is fictional, test placeholder allergen text only; real menus must be reviewed by business. Add Italian and English equivalents if enabled site languages. Enable menu; open published menu from actual link. Download QR PNG for each locale using generated link, scan with your iPhone under authorized hosting access. Verify canonical sitovela.vercel.app and correct language/site/menu (not another tenant). 
**Pass:** correct published menu/QR on phone. **Fail:** wrong URL/language or misrepresented prices.

### COM04 — Blog + SEO
Growth → Blog create QA article one; enable blog and publish. Guest opens index and detail. Edit article; current revision becomes draft until republished; verify actual public availability/old or unpublished revision according to status, not new private draft. Publish second revision. SEO → select existing actual page slug and locale, set title "QA page SEO" and description, save; open published page and inspect browser title / metadata. Preview noindex remains.
**Pass:** intended public revision + metadata, private draft not public. **Fail:** private content leaks, incorrect title/slug or missing preview exclusion.

### COM05 — Analytics consent choice
Use only test site with ANALYTICS_MODE=aggregate, site analytics enabled and public actions enabled. Open Growth Analytics report, record baseline A. Fresh guest profile (no site preference) opens site, declines or leaves unselected and reloads; no new counted page views. Allow statistics deliberately, then navigate to another page/reload; subsequent counts increase. Withdraw/decline and navigate/reload twice; no further increments. Use a separate profile without other testers running concurrently; compare report after allowing time for asynchronous response. LocalStorage preference is per site/browser; no visitor identity, marketing cookies or unique visitor claims. Provider access logs remain separate.
**Pass:** no counting before opt-in/after withdrawal, aggregate only. **Fail:** disable analytics and investigate; don't claim compliance from this test alone.

### COM06 — Support + notifications
A → Growth → Support: open fictional ticket "QA support test" with non-sensitive reproduction steps. F → /en/admin/support (or Administration → Support desk), open ticket, reply and change status. In A reload workspace and check reply plus notification, mark read; B never sees A response. Also check notification created for test order where applicable. These are shared workspace events, not automatic outbound mail.
**Pass:** scoped replies, state and read flag. **Fail:** missing duplicate notification or privacy leak.

## 7. Stage F — user rights and real pilot operations

### PRIV01 — Terms acknowledgement and downloads
A → /en/account/privacy (IT counterpart). Read development terms/privacy notices and record versioned acknowledgement. Reload and verify recorded receipt (not final commercial terms/consent to unrelated processing). Verify MFA, download own account JSON and owned site export. Inspect privately: correct identity/own workspace, draft and published snapshot/media metadata where applicable; no B data/passwords/secrets. These are limited exports, not full GDPR disclosure/backup. Securely dispose of test downloads when done.
**Pass:** correct recorded version, limited authorized exports. **Fail:** any unauthorized data or mislabeled export.

### PRIV02 — Manual privacy requests
A → privacy centre: submit fictional access/rectification request; F → /en/admin/release → Privacy queue, mark Reviewing, reply and permitted completion; verify A sees response. New test request; cancel outstanding request as A before handling. Submit fictional erasure request with required acknowledgement; while Auth identity exists, founder must be prevented from marking actual erasure complete. **Do not delete a real Auth user for this test**, do not say status button deletes data. For actual rights handling, follow privacy runbook, identity checks, legally appropriate retention, inventory and secure provider actions.
**Pass:** transitions and erasure guard. **Fail:** false completion, missing response or private data leak.

### PRIV03 — Pilot invitations/feedback
F → /en/admin/release → Pilot invitations; enter exact M verified controlled email, expiry (e.g. 7 days). Separately authorize the person through Vercel protection; app invitation doesn't send email or grant hosting access. M → Account → privacy/participation → current acknowledgement + MFA → accept. Wrong recipient B should not accept. M submits blocking fictional issue (severity, reproducible steps, expected/actual), F triages, records response and resolves only after appropriate QA proof; M sees response. Revoke invite, verify further pilot submissions denied; workspace rights remain as configured. Remove hosting access separately.
**Pass:** correct recipient, scope, status, response and revocation. **Fail:** invite/feedback bypass or hidden blocker. External real pilot requires reviewed arrangements and actual provider access; local simulation not evidence of demand.

## 8. Stage G — external providers (when ready, not needed to install)

### PAY01 — Stripe subscription sandbox
Leave BILLING_MODE=demo until deliberately ready. Use dedicated Stripe sandbox only, Stripe test key (sk_test_...), same sandbox webhook signing secret (whsec_...), server-only Vercel values; existing service key. Follow docs/OPERATIONS.md exactly: webhook target https://sitovela.vercel.app/api/stripe-test-webhook, snapshot checkout.session.completed, checkout.session.expired, customer.subscription.created/updated/deleted. Stripe signed deliveries must reach the intended handler: hosting protection may block callback; use a properly authorized isolated test callback route/setup and do not remove broad protection just to get a green webhook. Verify signature validation; don't place bypass tokens or secrets in webhook URLs/logs. Configure sandbox Customer Portal cancellation and payment-method update, no plan change. Set BILLING_MODE=test, redeploy; A owner MFA → Test billing → choose Professional monthly; checkout shows €39 in Stripe test environment. Follow official test documentation; never enter a real payment card. Confirm return page does not itself assign entitlement, verify actual signed webhook processing and exact ledger status, replay from sandbox delivery controls safely, open portal cancel, verify signed state. Test abandoned/expired retry. No actual paid entitlement, real subscription, payout or tax receipt.
**Pass:** sandbox actual provider, signature/dedup/price, portal transitions and no money/plan grant. **Blocked:** not configured / callback blocked. **Fail:** money movement, mismatch or duplicate event; disable mode and investigate.

### PAY02 — Connect sandbox
Keep CONNECT_MODE=demo until ready. In Stripe Connect test environment verify supported onboarding; STRIPE_CONNECT_TEST_KEY server-only sandbox key; CONNECT_MODE=test. Use A Business owner MFA → Growth → Merchant onboarding → hosted sandbox link. Complete appropriate fictional test steps, return, refresh provider status. Test expired link renewal; pending/incomplete requirements must never be shown as commercial approval. No real identity documents, merchant charges, refunds or payouts.
**Pass:** genuine sandbox account and observed status linked to right workspace. **Blocked:** prerequisite not configured. **Fail:** wrong account, real provider mode or misleading approval.

### DOM01 — Custom domain (defer until purchased)
Current Vercel address is sufficient for all basic work. Keep CUSTOM_DOMAIN_ROUTING=demo. Later use a test domain you control: A → Operations → domain claim for QA site. Compare exact hostname and claim, configure DNS TXT _sitovela.<hostname> value shown, Vercel → Settings → Domains add hostname; follow project-specific DNS records, wait for valid HTTPS/certificate. Review ownership/site ID, then approved operator uses supabase/activate-domain-v0.33.sql with exact values. Set CUSTOM_DOMAIN_ROUTING=live, redeploy; test root/navigation in both languages on verified custom hostname, unknown host denied, canonical login still at sitovela.vercel.app. Public tools canonical. No automatic purchase or transfer. 
**Pass:** verified DNS, HTTPS, correct routing and canonical Auth. **Blocked:** no domain purchased, do not pretend test passed. **Fail:** wrong tenant/site/host mapping or invalid HTTPS.

## 9. Stage H — accessibility, infrastructure and commercial readiness

### REV01 — Device and accessibility
Run actual journeys (home, pricing, register/login, owner workspace, builder, admin QA, published site):
- iPhone Safari (portrait/landscape), desktop Chrome/Edge, Firefox if available, Android if available; light/dark, IT/EN; narrow 320–390 px and desktop. No horizontal scroll or invisible controls.
- Keyboard only: Tab/Shift+Tab, Enter/Space, Escape to close menus, logical focus, visible focus, skip link; form labels, required, errors and success announced.
- 200% zoom/reflow, readable contrast and reduced-motion preference, screen reader (VoiceOver on iPhone/macOS or NVDA on Windows). Make sure the editor and QA actual mutation feedback are announced and controls reachable.
- Use axe/Lighthouse accessibility as additional signals, not a substitute for manual test. Record browser/assistive technology and unfinished checks.
**Pass:** tested journeys have no blocking barriers; if independent assessment needed it remains separate. **Fail:** unreachable actions, invisible text, unlabeled critical input.

### REV02 — Performance and errors
In authorized Chrome DevTools, Network disable cache for cold test, emulate reasonable mobile connection; record actual timings/LCP/CLS where available, then enable cache and repeat warm. Run local/hosted smoke where appropriate (installation guide). Record URL, actual device, cache, network, date, build, and any gate impact. Sample both home languages, pricing, templates, login, owner workspace and published site. Review Console and Network for unexpected errors/5xx, Vercel Logs and Supabase Auth/DB logs for corresponding timestamps. Distinguish intentional 401/403/404 from failures; no secret payloads. Agree explicit performance budgets before real pilot; local 10s DOMContentLoaded/2 MB sampled transfer regression thresholds are loose engineering guards, not user-experience targets or hosted Core Web Vitals.
**Pass:** measured agreed actual conditions and no unexpected errors. **Fail:** repeated 5xx, slow/unusable journeys, or unresolved browser errors. No load-testing public/provider endpoints without authorization.

### REV03 — Backup and isolated restore
Record current DB backup method, date, private storage, and separately copy private Storage objects (metadata doesn't contain image bytes). Obtain a dedicated isolated restore target, not your active SitoVela project. Follow provider supported restore on your plan; restrict access, don't send emails or external webhooks, point only a disposable local/test app at isolated copy using its own credentials. Verify expected Auth/tenant/access policies, draft/public snapshot, records and image references + actual bytes; test read-only workflows, document time and failures. Revoke disposable credentials and remove isolated copies securely only after validating retention/backup arrangements. Test recovery of previous code commit separately. Do not restore test data over active system, delete records or assume JSON exports are full backups.
**Pass:** actual isolated hosted restore completed and timed, including Storage. **Blocked:** no suitable backup/restore provision; don't count local embedded restore as cloud proof.

### REV04 — Commercial and independent review
This case is intentionally not satisfied by code or the presence of legal pages. Use F → Administration → Release control centre (/en/admin/release), review 10 evidence items. For each, save actual reference to a review or mark blocked. Check evidence matches current configuration. Independent reviewers must identify weaknesses, not simply agree with the founder.

Before V1.0, complete this separate checklist:
- **Business identity + name:** verify name availability and brand/domain/trademark conflict; purchase a suitable domain only after choosing. Decide business entity/Partita IVA/appropriate activity classification with an Italian accountant. Verify VAT, recurring-subscription terms, pricing/tax presentation, invoicing/e-invoicing obligations and tax records for your actual arrangement. Do not rely on non-fiscal drafts as receipts/invoices.
- **Costs and hosting:** confirm Vercel/Supabase plans and terms permit intended commercial deployment, access/recovery features, limits, regions, backups, logs, storage and transfer. Estimate monthly platform + SMTP + Stripe + support costs at 10/50/100 customers; compute margin from actual per-plan costs and founder labour. Decide support hours, cancellation, system uptime expectations, incident coverage, supplier fees, domain cost and refund handling. No guaranteed revenue.
- **Legal/privacy:** have actual controller identity/contact, notices and terms, supplier/processor agreements, lawful purposes, retention and deletion, appropriate data handling/transfers and website-owner obligations reviewed by a qualified professional. Review actual cookies/storage + provider logs; don't claim compliance from a checkbox. Prepare support/rights requests procedure and real data export/deletion process.
- **Security:** independent review of Auth, tenant separation/RLS/scoped RPCs, service keys, permissions, actual abuse controls, rate limits, CAPTCHA/bot strategies, session policy, admin MFA recovery, website content/media abuse, signed webhooks, secrets rotation and incident response. Review actual hosted logs and dependency risks. Do not store test secrets in Git; verify latest dependency advisories. Fix and retest every critical issue.
- **Commercial billing:** subscription sandbox is NOT production billing. Need full verified live subscription entitlement lifecycle (initial purchase, trial if offered, plan change, failed renewal, retry, cancellation/refund, downgrade/resource conflicts and reconciliation), tax/invoice flow and merchant payment obligations. No real key or payment before authorized implementation and professional review.
- **Reliability/accessibility:** actual device accessibility and hosted performance F/H tests; full service restore evidenced; downtime and support owner; monitoring with appropriate privacy controls.
- **Genuine pilot:** recruit a few consenting small businesses only within an appropriately protected pilot and reviewed arrangements, not paying public customers. Offer intentional fictional or approved limited content. Assign actual tasks: create site, edit content, publish preview, contact support, assess whether they would pay monthly at stated pricing. Capture problems and feedback; resolve blockers; repeat affected tests. Do not use their real customers/data without a properly reviewed basis and arrangements. Validate market need, not just technical completion.
- **Go/no-go:** every functional hosted case has genuine pass for final representative deployment; external checklist accurately recorded; no unresolved blocking feedback, no outstanding critical issues, verified guards, actual paused/active settings understood. Resolve privacy requests appropriately. Archive evidence and make a deliberate separate founder decision. "Ready for founder review" in QA is a manually evidenced review state, not independent approval or permission to launch. Any blocked/fail/untested item means the corresponding claim is unverified, not automatically waived. If you choose a smaller launch scope later, document decision and adjust release requirements only through an explicit reviewed change.

## 10. My next actions, in order

1. Install V0.60 and send the one-row SQL verifier and /api/health response. Confirm QA centre open with founder MFA and deployment ID (no keys). Check DEP01–04.
2. Test public pages, pricing and templates in both languages; save actual results.
3. Check current Supabase SMTP/OTP situation. If not working, stop new signup, configure later, record blocked. Existing verified accounts can be used only in correctly configured protected setup.
4. Create two isolated fictional workspaces safely; test roles and access before publishing.
5. Exercise the builder and public snapshot lifecycle; then complete fictional operations/commerce and privacy.
6. Close test signup and public actions when not actively testing; restrict deployment and archive evidence for prior builds. If any data leak or unexpected charge ever occurs, stop immediately.
7. Bring me the failures in a batch rather than "next": case ID, precise route, screenshot without secrets, expected/actual, build/version, browser, time. We solve these before more release milestones.
8. Keep Stripe/Connect and custom domain marked blocked until truly configured; prepare business, professional and independent review steps at your pace. No need to purchase the domain today.
9. Only after resolving findings, create a stable candidate and run final evidence/production-readiness review. V1.0 needs deliberate commercial implementation and authorization.

## Official external references and supporting docs

Installation: VALIDATION_INSTALL.md. Archive includes detailed historical instructions: AUTH.md, ACCESS.md, BUILDER.md, OPERATIONS.md, GROWTH.md, RELEASE_CANDIDATE.md, PRIVACY_OPERATIONS.md, SECURITY_REVIEW.md, OPERATIONS_RUNBOOK.md, TEST_REPORT.md. Historical version references describe that release, not today's readiness.
- Supabase SMTP restrictions/configuration: https://supabase.com/docs/guides/auth/auth-smtp
- Supabase templates: https://supabase.com/docs/guides/auth/auth-email-templates
- Supabase rate limits: https://supabase.com/docs/guides/auth/rate-limits
- Supabase MFA: https://supabase.com/docs/guides/auth/auth-mfa
- Supabase backups: https://supabase.com/docs/guides/platform/backups
- Vercel protection: https://vercel.com/docs/deployment-protection
- Vercel system env: https://vercel.com/docs/environment-variables/system-environment-variables
- Vercel domain: https://vercel.com/docs/domains/working-with-domains/add-a-domain
- Stripe sandbox testing: https://docs.stripe.com/testing
- Stripe webhook signature: https://docs.stripe.com/webhooks/signature
- Stripe Connect hosted onboarding: https://docs.stripe.com/connect/hosted-onboarding
- GDPR official text: https://eur-lex.europa.eu/eli/reg/2016/679/oj
- Italian Garante cookie guidance: https://www.garanteprivacy.it/temi/cookie
- Italian Agenzia delle Entrate: https://www.agenziaentrate.gov.it/
- WCAG: https://www.w3.org/TR/WCAG22/

**Final rule:** Never confuse an installed feature with proven functionality, a technical test with commercial readiness, or planned income with revenue.
