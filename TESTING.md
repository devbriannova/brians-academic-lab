# Current release: Owner Workspace 2

Read **LAUNCH-NOW.md** first. It describes the new resilient dashboard, explicit portrait controls, safe initialization and exact deployment steps. Historical verification counts and older setup notes below do not establish this release is live.

# Current owner/profile update

See **OWNER-DASHBOARD-UPDATE.md** for the latest changes, required backend deployment and this round's actual verification results. Earlier counts below are historical.

**Latest revision:** See LATEST-UPDATE.md for current WhatsApp behaviour, connection diagnostics and this round’s verification scope. Older entries below describe earlier releases.

# Test results and launch verification

Tested during this development handoff using Node.js 22 and 24 (the final frontend toolchain requires 24.12+), a real headless Chromium browser and local Firebase emulators. Synthetic names, numbers and email addresses occur only in tests and emulator records, not as business contact information or testimonials.

## Passing checks

| Layer                                   |     Result | Coverage                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------------- | ---------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit/validation tests                   |  27 passed | Exact ten services, KSh formatting, seven statuses, field/consent/date validation, optional email, type/size checks, WhatsApp configuration, server amounts, path traversal, disguised files, PDF/OOXML format checks and search tokens; policy metadata, production draft guards and offline Firebase configuration validation                                                                                         |
| Firestore/Storage rules                 |   8 passed | Public read access, own-order isolation, unauthorized access denial, server-only writes, internal history protection, scoped queries, role-forgery denial, reservation/size checks, no overwrite and no direct download                                                                                                                                                                                                 |
| Real callable emulator flows            |  30 passed | Anonymous Auth, private drafts, actual PDF upload and server verification, committed order confirmation, strong reference/code, idempotent submission, tracking isolation, admin authorization, guest-account linking, email/password login, password reset request, real status/quote updates, private notes, concurrency rejection, search/filtering, service prices, content/settings writes and customer suspension |
| Browser frontend preview                | 109 passed | Four full policy pages and draft notices, expanded About copy, public routes, all navigation destinations, exact hero copy, ten service cards, service search/empty state, preselected ordering, setup-disabled submission, attachment selection/removal/rejection, required errors, admin isolation, honest offline failures, light theme, mobile menu and no horizontal overflow at 360/390/768/1280 px               |
| Browser connected to Firebase emulators |  12 passed | Live catalogue unlocks ordering; review/edit preserves details and files; real frontend uploads and commits order; reference/code tracking; signup links guest order; private customer documents; ordinary customer admin denial; claim-authorized staff login; admin status update reaches database and tracking                                                                                                       |
| Production compilation                  |     Passed | Vite build; source syntax check; no frontend privileged secrets or emulator settings in delivered public build                                                                                                                                                                                                                                                                                                          |

**Latest Enterprise configuration handoff: 144 checks rerun and passed** (27 unit tests, 109 separate offline-browser regression checks, 8 configured-build smoke checks). The 30 callable, 8 security-rules and 12 connected-browser checks shown above passed in the preceding handoff and were not rerun for this frontend-only provider/configuration change. The browser checks had no uncaught JavaScript errors. Some negative rules tests intentionally logged permission-denied messages; these are expected successful denials.

Desktop, mobile, light-theme, form, policy, About and connected admin viewport screenshots were visually inspected for unreadable text, clipping, overlap and missing content. Browser viewport tests do not prove native-device behavior, slow-network behavior, real reCAPTCHA or email delivery.

## Repeat the tests

From the project folder:

```bash
npm ci
npm --prefix functions ci
npm test
npx firebase emulators:exec --project demo-digital-lab --only firestore,storage "npm run test:rules"
npx firebase emulators:exec --project demo-digital-lab --only auth,firestore,storage,functions "node test/flows.emulator.mjs"
```

Use Java 21+ for the supplied pinned Firebase CLI emulator versions and Node.js 24. The callable test refuses to run outside an emulator environment. It seeds its own demo data; do not target a production project.

Portable Python browser regression scripts are included in `test/`. They use real headless Chromium against the built files and, for the connected suite, the local Firebase emulator network. Browser tooling is optional for operating the product.

### Optional manual emulator frontend

Copy `.env.example` to `.env.local` and use these **demo-only** public values:

```dotenv
VITE_FIREBASE_API_KEY=demo-key
VITE_FIREBASE_AUTH_DOMAIN=demo-digital-lab.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=demo-digital-lab
VITE_FIREBASE_STORAGE_BUCKET=demo-digital-lab.appspot.com
VITE_FIREBASE_APP_ID=demo-app
VITE_FIREBASE_REGION=europe-west1
VITE_USE_EMULATORS=true
```

Start `npm run emulators` in one terminal. Seed from another:

```bash
export GCLOUD_PROJECT=demo-digital-lab
export FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
export FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
npm run seed -- seed
npm run dev
```

Only localhost/127.0.0.1 may use emulator mode. Remove those values before a public deployment. Demo project IDs do not connect to real Firebase resources.

## Still required against your real project

### Authentication and access

- Create a customer, receive and use the real verification email, sign out/in and exercise a real reset link.
- Confirm project password policy and enumeration protection. Check expired sessions, wrong passwords and offline errors.
- Provision the administrator claim with the trusted script. Confirm an ordinary customer cannot call admin APIs directly.
- Verify App Check tokens and enforcement on your actual frontend domain; local emulators cannot certify this.

### Orders and attachments

- Place a real test order with no attachment, then with each supported file format. The automated upload path used PDF; all other formats need realistic file samples in your deployment.
- Verify large-file progress, rejection of zero-byte/oversized/disguised/macro-bearing files, retries after an interruption and error messages.
- Download an attached file as owner and admin. Verify three-minute URL expiry, correct generation and content disposition. **Real IAM signed downloads were not exercised here.**
- Test another customer cannot read full details or obtain a document link. Test wrong and lost tracking codes.
- Change availability or a pricing option while another customer is composing a request; server validation must reject stale/unavailable choices.
- Confirm cleanup schedule removes expired draft blobs and records, preserves submitted attachments, and does not accumulate a backlog.

### Administration

- Test every requested status and payment record, accept/reject workflow, internal notes, completion dates and confirmed quotes.
- Check multiple pages, search prefixes, sorting and combined status/search queries with the **deployed indexes**. The Firestore emulator does not establish that production composite indexes have finished building.
- Change service prices, placeholder flags, descriptions and contact settings; reload public pages to confirm they display persisted data.
- Suspend/restore a customer. Confirm suspension blocks new requests without preventing historical access.

### Responsive and accessible UI

- Check Android Chrome and iPhone Safari on real hardware, including date picker, file picker, keyboard, orientation and menu.
- Test keyboard-only navigation, visible focus, form errors, screen reader labels, zoom, reduced motion and both themes.
- Test long filenames, long customer names, 5,000-character requirements, crowded tables and slow connections.
- Test WhatsApp on desktop and mobile with your official configured number. It should never include the tracking secret.

### Launch operations

- Replace draft terms; approve prices, contacts, hours, cancellation/refund terms and retention practices.
- Configure CSP on the chosen host and verify actual Auth, App Check, fonts and downloads are permitted.
- Run dependency advisory review, backup/restore rehearsal and budget/monitoring setup.
- Perform an independent security review as scale and sensitivity warrant.

## Honest scope

The supplied Firebase project has not been verified live; there is no public deployment URL, payment gateway, SMS delivery, independent penetration test or physical-device test in this delivery. Dashboard notifications are customer-visible order updates, not push/email/SMS notifications. Public reviews and customer metrics remain clearly marked placeholders.

## Optional repeatable browser checks

Install Python 3.10+ and the optional browser test dependencies:

```bash
python -m pip install -r test/requirements.txt
python -m playwright install chromium
```

For the unconnected preview suite, explicitly disable Firebase (the tracked configuration otherwise remains active), then run:

```bash
VITE_DISABLE_FIREBASE=true npm run build
python test/browser.preview.py
```

For the connected suite, configure the **demo-only** `.env.local` values above, build again, and run:

```bash
npm run build
npx firebase emulators:exec --project demo-digital-lab --only auth,firestore,storage,functions "node test/flows.emulator.mjs && python test/browser.connected.py && node --test test/security.emulator.mjs"
```

The callable flow test seeds the demo catalogue before the browser suite. Connected browser tests create synthetic customers and grant a role through the local emulator Admin API, never through a production customer interface. They require a fresh emulator run. The scripts write results and screenshots under `test-results/`, which is ignored by Git. External requests are blocked in these browser tests; system fonts are expected when Google Fonts is unavailable.

Remove the demo `.env.local` and rebuild before making an unconnected public preview. Never publish a build with emulator mode enabled.

## Policy and configuration boundary

Latest checks include 11 policy/configuration unit tests and complete policy-paragraph rendering checks. Policy drafts are not legal approval; proposed retention periods do not implement deletion. Production draft-policy rejection is unit-tested; real App Check and production deployment remain unverified. Configuration-helper tests use synthetic public values and never connect to a Google project.

The final bundled `dist` now contains the supplied public **academic-lab** settings, uses the Enterprise provider and has emulator mode disabled. The connected browser suite was tested using a temporary emulator-configured build, then the release build was rebuilt without the emulator configuration. The Firebase vendor chunk generates a size advisory (about 611 kB uncompressed); compilation succeeds.

## Supplied Enterprise configuration verification

The final package was reopened and checked for exact supplied Firebase values and Enterprise site key, matching `.firebaserc`, Enterprise-provider selection, disabled emulator mode, no duplicate script initialization, no Analytics initialization, and preserved draft policy metadata. A separate blank-settings build was used for the 109 offline browser checks; it is not shipped as `dist`.

Eight smoke checks were run on the final public-configured build with **all external network requests blocked**: homepage render, Enterprise loader request, honest unavailable-catalogue state, desktop overflow, disabled ordering, complete policy paragraphs, mobile overflow and no uncaught JavaScript errors. Desktop/home and mobile/policy viewport screenshots were inspected for missing content, unreadable text, clipping and overlap. These checks do **not** verify the site key registration, reCAPTCHA score/key type, authorized domains, live Auth, Firestore, Storage, App Check tokens or deployed functions. Console setup and real deployment acceptance remain required.


## Cloudflare error 100324 follow-up

For this deployment-only revision, **29 unit/configuration tests** and **8 configured-build smoke checks** passed. A fresh production build was tested with `.env.local` temporarily absent, proving that the tracked public `.env.production` supplies the Firebase settings to a Git-based build. The compiled frontend assets are unchanged from the configured handoff; no new UI layout is introduced.

**Wrangler 4.171.1 `deploy --dry-run` passed** with the explicit static-assets configuration. The rebuilt `dist` has no `_redirects`, no Cloudflare Vite-plugin-generated Wrangler configuration and no emulator configuration. Native Workers SPA fallback is configured in `wrangler.jsonc`. A dry-run validates local configuration/packaging but does not submit a version to Cloudflare or prove live publication; the owner must redeploy from the connected repository.

Deprecation/audit notices and the Firebase chunk-size advisory are separate from the reported redirect-loop failure. This revision addresses deployment configuration; it does not claim all tooling audit warnings have been removed. Do not use `npm audit fix --force` as a redirect fix.

## Netlify / Google / owner-profile revision

**223 local checks passed:** 34 unit/configuration checks, 38 callable emulator flows, 8 security-rule checks, 16 connected browser checks, 110 offline browser checks and 17 smoke checks of the final public-configured build. These replace earlier round totals rather than adding to them.

Coverage includes exact verified-owner identity enforcement, server validation of HTTPS profile images and optional scores, persisted admin card/profile edits, public server-managed badge rendering, Google popup/redirect and anonymous-linking integration, retained consent, reduced-motion styling and WhatsApp recipient/message checks. Live OAuth and cloud App Check were not completed. External requests are blocked in the configured smoke tests.

Final authentication and founder/admin renders were inspected. A floating WhatsApp shortcut covering mobile authentication text was removed from signed-out authentication routes; authentication renders were checked again after the entry animation finished. No founder portrait or customer review was fabricated.

The ZIP is reopened to check configuration, production assets, ten services, documentation and exclusion of dependency/cache/log folders. Netlify publication, real-device OAuth, Firebase console setup, functions deployment and owner claim activation remain operator acceptance steps.

## Latest professional UI refinement — supersedes previous totals

**241 checks passed:** 39 unit/configuration tests, 43 callable emulator flows, 8 security-rule tests, 23 connected browser checks, 110 offline browser checks and 18 public-configured UI checks. A functions discovery timeout on one run was resolved by allowing a longer local startup; the subsequent emulator run passed.

New acceptance coverage verifies all ten distinct previews, 48px-or-taller order buttons, emoji message round-trip encoding, correct WhatsApp recipient, blank guest name, preview pause/play, reduced motion, direct service selection, change-service input retention, cleaned Google UI, persisted crop upload through the emulator backend and signed-in contact prefilling. Server upload cases include non-admin rejection and invalid image rejection.

Desktop/mobile renders were inspected for service cards, selected-service forms, authentication and the crop editor. Two visual issues were corrected: contained the document miniature and omitted the floating shortcut from order/contact/admin forms. The affected mobile renders were rechecked. The final production build was rebuilt with emulator mode disabled, and the ZIP reopened for integrity/configuration checks.

Cloud OAuth, App Check enforcement, Netlify publication and real-device drag/crop behaviour still require live acceptance. The synthetic test photo is not included as a founder portrait. Production draft-policy ordering guards remain active.
