# Current release: Owner Workspace 2

Read **LAUNCH-NOW.md** first. It describes the new resilient dashboard, explicit portrait controls, safe initialization and exact deployment steps. Historical verification counts and older setup notes below do not establish this release is live.

# Current owner/profile update

See **OWNER-DASHBOARD-UPDATE.md** for the latest changes, required backend deployment and this round's actual verification results. Earlier counts below are historical.

**Latest revision:** See LATEST-UPDATE.md for current WhatsApp behaviour, connection diagnostics and this round’s verification scope. Older entries below describe earlier releases.

# DEV BRIAN DIGITAL LAB

### Making Everything Clear & Amazing.

A dark-first, responsive digital agency platform built with HTML5, CSS3, modular JavaScript, Vite and Firebase. Designed for students, individuals and small businesses in Kenya.

**Delivery status:** source code and a build containing the supplied public Firebase/Enterprise settings. Local Firebase emulator flows were exercised in the preceding handoff; this package is **not deployed or verified against the live Firebase project**. Do not advertise it as accepting orders until the setup and launch checklist below are complete.

## Included

- Home, About Us, Our Services, Pricing, Place an Order, Track My Order, Contact Us, Customer Dashboard and Administrator Dashboard.
- Purple/cyan corporate design, animated brand illustration, light/dark theme, mobile navigation, keyboard focus, reduced-motion support and accessible form labels.
- Exactly ten launch services, matching the requested descriptions. Initial KSh prices are clearly marked editable placeholders.
- Hybrid fixed/custom quotation pricing, private attachments, order review, database-confirmed receipt, unique reference and private tracking code.
- Optional-email guest ordering; guest-to-account linking; email/password and Google popup/redirect authentication, email verification and password recovery. Animated authentication respects reduced motion.
- Customer order history, progress, documents, dashboard notifications and support links.
- Server-authorized admin overview, order updates, private notes, quotes, delivery estimates, manual payment records, service/pricing edits, customer suspension and public content/settings management.
- Prefix search, status filters, date sorting and 20-record cursor pagination for orders; searchable, paginated customer directory.
- Configurable WhatsApp links and an enquiry builder. No invented contact information, testimonials, certifications or customer metrics.
- Firestore/Storage rules, transactional callable functions, format validation, rate limits, App Check and draft cleanup.

## 1. Run the frontend preview

Use **Node.js 24 LTS (24.12+)** and npm for the frontend and test tooling. Deployed Cloud Functions use the Node.js 22 runtime. Commands below run from the extracted project folder.

```bash
npm ci
npm --prefix functions ci
npm run dev
```

The development server binds to localhost. The tracked public configuration initializes Firebase even when a repository build has no `.env.local`. Connection failures are reported honestly; an explicitly disabled-Firebase test build shows the offline setup preview. Service search, navigation, theme switching, form structure and attachment selection work; nothing fakes a saved order.

The included `dist/` is compiled with the supplied public Firebase settings for static hosting, **not a standalone double-click HTML file**. Serve it over HTTP, or rebuild after changing the configuration.

## 2. Create the real Firebase backend

1. Create a Firebase project. Select a suitable region for Firestore, Storage and your users. The supplied functions use `europe-west1`; keep `VITE_FIREBASE_REGION` in sync if you change the server region.
2. Enable **Blaze billing**. Cloud Functions, Scheduler and current Firebase Storage provisioning require billing-enabled projects. Static Cloudflare hosting can be free; this does not make the backend guaranteed free. Set budget alerts, quotas and sensible limits.
3. Create Cloud Firestore in production mode and provision the default Storage bucket. Use its exact name, including `.firebasestorage.app` or `.appspot.com` as shown by Firebase.
4. Enable Authentication: **Email/Password**, **Google** and **Anonymous**. Configure the Google support email and authorize your exact Netlify/custom domain. Enable email-enumeration protection. Configure password policy for at least 12 characters, a suitable verification/reset email template, your sender identity and authorized domains.
5. Register a Firebase web application. Copy its **public web config** into `.env.local` using `.env.example`. Firebase web API configuration is public; it is not a service-account secret.
6. Register App Check with a **reCAPTCHA Enterprise** site key for your frontend domains. Put the public site key in `VITE_RECAPTCHA_SITE_KEY`. Register the Enterprise site key in Firebase App Check and authorize the final frontend domains. No reCAPTCHA secret belongs in frontend files. Production callable functions enforce App Check. Observe metrics and enable App Check enforcement for Firestore, Storage and Authentication where supported.
7. Install dependencies, log in with an authorized owner account, and select your project:

```bash
npx firebase login
npx firebase use YOUR_PROJECT_ID
npx firebase deploy --only firestore,storage,functions
```

During Storage rules deployment, grant the Firebase service identity the required permission to consult Firestore documents for cross-service rules. Verify this through a real permitted upload after deployment. Do not loosen the rules to work around deployment errors.

## 3. Seed services and grant the owner role

The script uses trusted Application Default Credentials on your own machine, **not** browser configuration. Use an authorized operator identity; never commit or upload a service-account key.

```bash
gcloud auth application-default login
export GCLOUD_PROJECT=YOUR_PROJECT_ID
npm run seed -- seed
```

This creates only missing records and preserves existing prices/settings. Create your owner account through the website, verify its email and copy its UID from Firebase Authentication:

```bash
npm run seed -- admin OWNER_ACCOUNT_UID
```

Sign out and back in to refresh the claim. `/admin` now opens the administration workspace. Ordinary accounts cannot grant roles. To revoke staff:

```bash
npm run seed -- revoke-admin STAFF_UID
```

Revocation prevents future admin tokens, but already-issued ID tokens may remain valid for up to one hour. See SECURITY.md for the operational boundary.

## 4. Enable short-lived private downloads

Downloads use an authenticated callable function to check ownership/admin role, then produce a **three-minute signed Storage URL**. No public document library is exposed.

Ensure the deployed function's actual runtime service account has Storage object read/update permissions for the bucket and `iam.serviceAccounts.signBlob` for signing as itself. For example, grant the **Service Account Token Creator** role on that specific service account to itself, rather than granting it across the entire project. Enable the IAM Service Account Credentials API. The deployment operator must verify the runtime identity in Cloud Functions/Cloud Run; it can differ by project.

Test a download from the customer and administrator accounts, and ensure another customer is denied. Signed URL generation and delivery are production-only checks in this handoff: local emulators do not verify real IAM signing.

## 5. Deploy the frontend

```bash
npm run build
```

### Cloudflare Pages

- Connect the repository, use `npm run build` and output directory `dist`.
- Select Node.js 24 and add the public `VITE_…` values as build environment variables.
- `public/_headers` supplies a restrictive CSP and other security headers; `public/_redirects` supplies the SPA fallback.
- Add the deployed domain to Firebase Auth authorized domains and reCAPTCHA/App Check.
- Verify CSP allows your actual authentication and App Check traffic. If you use a custom Auth domain, add only that trusted domain to the frame allowlist.
- Never deploy `VITE_USE_EMULATORS=true`.

### Firebase Hosting alternative

```bash
npm run build
npx firebase deploy --only hosting
```

Hosting configuration includes routing and baseline headers. Firebase Hosting does not consume Cloudflare's `_headers` file; mirror its CSP in `firebase.json` if you choose this hosting option. Test Auth/App Check after changing headers.

## 6. Complete business setup in the admin dashboard

- Supply the official WhatsApp number (international digits), email and hours. Until configured, contact actions clearly explain that no message was sent.
- Review all ten service prices, descriptions, scope limits and delivery estimates. Remove each placeholder flag only after confirming the rate.
- Review the About text and homepage copy.
- Approve a lawful privacy/retention policy, refund/cancellation terms, revision policy and quotation workflow before accepting real customers. The supplied terms are explicitly a draft.
- Keep reviews/metrics as placeholders until you have verified information and customer permission. Their honest placeholder layout is intentionally not a fabricated review editor.

## Order workflow

1. Customer chooses an available service, gives details, optional email, a requested date and optional files; consents to terms.
2. The review screen is **not** a submission confirmation.
3. A guest Auth identity is created if necessary; the backend creates a private draft.
4. Server-reserved files upload with progress, then pass server size/signature/container validation.
5. A Firestore transaction commits the order, reference mapping, customer record and audit entry. Only its successful response triggers the receipt.
6. Customer saves their reference and 32-character private tracking code. Tracking returns a limited view, not contact details or downloadable files. The code is not included in WhatsApp messages.
7. Admin reviews, quotes, accepts/rejects, updates dates and records payment status. Customer-facing updates and internal notes are separate.
8. A guest can register **in the same browser session** to link the guest UID to an email account. Signing into a different existing account does not automatically transfer guest orders.

Do not navigate away while submitting. Retry after a network error uses the same draft within the session, avoiding duplicate records. Reloading the page loses the in-memory receipt/code and unsent form; save the confirmed receipt. A previously saved code remains valid for tracking. No hidden local storage of private tracking codes is used.

## Testing

```bash
npm test
npx firebase emulators:exec --project demo-digital-lab --only firestore,storage "npm run test:rules"
npx firebase emulators:exec --project demo-digital-lab --only auth,firestore,storage,functions "node test/flows.emulator.mjs"
```

Java 21+ is needed by these pinned emulator versions. See TESTING.md for the delivered results, browser checks and remaining production/device checks. The tests use explicitly labelled synthetic records only inside the demo project.

To manually explore a local connected frontend, use the emulator values documented in TESTING.md, run `npm run emulators`, seed against `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080` / `GCLOUD_PROJECT=demo-digital-lab`, then run `npm run dev`. The frontend rejects emulator mode on non-localhost domains.

## Source map

```text
src/main.js               Page rendering, navigation, form and dashboard controllers
src/styles.css            Shared design system and responsive layouts
src/catalog.js            Seed defaults and pure customer-side validation
src/firebase.js           Firebase client initialization and API adapter
functions/index.js        Callable server actions and scheduled draft cleanup
functions/validation.js   Authoritative validation and document signature checks
firestore.rules           Read isolation; no direct client writes
storage.rules             Reserved uploads; no overwrite or direct download
firestore.indexes.json    Ownership, search, filtering and cursor indexes
scripts/seed.mjs          Trusted seeding and administrator claim management
test/                     Unit tests and emulator security/integration checks
public/                   Brand icon, Cloudflare routing and headers
dist/                     Compiled public-configured build
```

## Intentional boundaries

- No online payment gateway, automated SMS or transactional order-email service. Payment status is a manual administrative record. Notifications are in-dashboard order updates, refreshed when loaded.
- File validation is **not antivirus scanning**. OOXML macros/executable entries are rejected; legacy Office documents/PDFs may still contain unsafe content. Add managed malware scanning before operating at scale or handling higher-risk uploads. Do not open untrusted documents without appropriate endpoint protection.
- No automated account deletion, OTP recovery of lost guest codes, social login, live chat, real-time push notifications or role-management screen.
- Draft cleanup is implemented but its deployed schedule, billing and throughput must be verified. A retention/deletion policy for submitted orders must be operationally defined.
- This is a tested foundation for launch, not a claim of a deployed business, independent penetration test or completed legal/compliance review.

## Firebase setup and policy drafts (latest update)

The public settings for **academic-lab** have been applied. The app is **not yet verified against your live Firebase backend**. No cloud deployment or owner authorization has been performed. Follow `FIREBASE-SETUP.md` and use `npm run configure:firebase -- firebase.web.json YOUR_PUBLIC_SITE_KEY`. This writes local settings without deploying or changing cloud settings. Never provide a service-account file, private key, password, or App Check secret.

Four drafted policy pages are included: `/privacy`, `/terms`, `/refunds`, `/acceptable-use`. About copy is expanded; review and sign-up link to the policies. Editable website text is in `src/policies.json`; individual Markdown copies and `OWNER-APPROVAL.md` are under `policies/`. Proposed retention targets are not automated deletion features. Owner identity, contacts, pricing/tax/refund choices and legal review remain required.

Production ordering and review submission are blocked while policies remain drafts. Local emulator tests can exercise those flows with synthetic data. Before launch, approve and synchronize `src/policies.json` metadata and `functions/legal-version.json`, set an actual effective date, and update stale draft references/copy. Orders record the accepted policy version; an outdated draft must be restarted rather than silently accepted under new terms. Do not set the approval flags merely to bypass review.

`test/policies.test.mjs` covers draft launch guards, policy metadata and the offline configuration helper. `npm run configure:firebase` requires a full public Firebase web configuration and public reCAPTCHA Enterprise App Check site key. Your complete public settings have now been applied. No real contacts, testimonials or legal-approval claims have been invented.

## Latest handoff: supplied Firebase and Enterprise settings

This ZIP now includes `.env.local`, `.firebaserc` and `firebase.web.json` with owner-supplied **public browser settings only**. The compiled `dist` uses these settings and has emulator mode disabled. No service-account credentials are included. `ReCaptchaEnterpriseProvider` replaces the former v3 provider to match the provided Enterprise site key. Do not add a separate inline initialization script or duplicate Firebase application initialization.

Console registration, host authorization, cloud deployment, seeded live service data and real App Check verification remain required. Production ordering stays blocked by draft policies even after a backend is deployed. Google Analytics is not initialized. Historical test results below do not prove the production project is operational. See FIREBASE-SETUP.md.

## Cloudflare Workers deployment fix

The deployment log showed a successful Vite build followed by Cloudflare error 100324: the former `/* /index.html 200` rule was rejected as a redirect loop. That rule has been removed from `public` and the rebuilt `dist`. The new `wrangler.jsonc` serves `dist` as static assets with native single-page-app fallback; no Worker script or Cloudflare Vite plugin is required. Wrangler is pinned as a development dependency.

For your existing **brians-academic-lab** Workers Build project, keep build command `npm run build` and deploy command `npx wrangler deploy` (or `npm run deploy`). Use the project folder containing `package.json` and `wrangler.jsonc` as the root. The build already runs separately, so `deploy` does not rebuild it.

Replace the previous project files with this handoff, especially `vite.config.js`, `package.json`, `package-lock.json` and `wrangler.jsonc`. Delete the old `public/_redirects`, stale `.wrangler` deployment metadata and old `dist` before a fresh build. Do not retain a Wrangler-generated `@cloudflare/vite-plugin` import from the failed auto-setup. Commit the actual source changes to the connected repository, not just the ZIP.

The tracked `.env.production` now supplies only the public **academic-lab** browser settings to production builds. `.env.local` is normally ignored by Git, so including it in a ZIP alone did not guarantee that Cloudflare received those settings. Build-time environment values configured in Cloudflare override the matching file values; remove any stale conflicting values. No Firebase administrator secrets should be placed in either file. Analytics remains disabled and draft policy guards remain active.

A local build and Wrangler dry-run can check package/configuration readiness, but only a successful deployment in your Cloudflare account verifies publication. Cloudflare hosts the frontend only; Firebase server deployment, App Check registration, domains and approved policies are still separate launch requirements.

## Netlify, owner profile and WhatsApp revision

Read **NETLIFY-SETUP.md** for the missing-configuration fix and required console steps. `netlify.toml` selects the frontend build, `dist` publish folder and SPA fallback. Tracked public configuration survives repository builds without `.env.local`; stale partial build overrides must be removed or completed.

The designated owner is **devbriannova@gmail.com**. Deploy the updated functions, then sign in with that verified email; the server-checked owner endpoint grants administrator/owner claims and the public Verified owner badge. Alternatively, an authorized operator can run `npm run seed -- owner`. Client-supplied emails or badge flags cannot grant privileges.

Administrators can edit the founder’s public name and bio and upload/crop their own photo in Business settings, and descriptions, KSh prices and optional 0–5 service scores in Services & prices. Scores are labeled owner-set, not customer reviews. No owner portrait was invented; the badge is server-controlled.

WhatsApp enquiries use **254748950572** with greeting, emojis, website source and optional visitor-entered name/reply email/service. The visitor still chooses to send in WhatsApp; tracking secrets and files are excluded. The floating shortcut is omitted on signed-out dashboard/staff authentication pages so it cannot cover the mobile form; footer/contact links remain available.

The final source and configured static build are included. Tests are local/offline or emulator-based, not proof of cloud deployment or successful live Google OAuth. Draft-policy order guards remain intact.

## Professional UI refinement

- WhatsApp messages use real emojis, readable line breaks and a clearly labeled website source. Guest names remain blank to complete; signed-in names are used when available. Messages are URL-encoded exactly once.
- Removed the persistent technical explanation/redirect link under Google. An alternate sign-in button is offered only when a blocked popup requires it; policy consent remains intact.
- Each of the exact ten service cards has a distinct lightweight animated illustration and a prominent full-width order button. These are illustrative demonstrations, not customer work. Pause/play and reduced motion are supported.
- Selecting a service confirms it directly; there is no repeat dropdown. Change service opens the selector in place without clearing entered details.
- Founder photo editing supports tap/drag upload, square crop, zoom, position sliders, pointer dragging, rotation, reset and cancel. Save business settings publishes the image through the administrator-checked server.
- Floating WhatsApp shortcuts are omitted from order/contact/admin forms to keep controls unobstructed.

**Deploy the updated functions as well as the frontend for photo uploads.** Follow NETLIFY-SETUP.md. The release is tested locally, not deployed to your cloud project.
