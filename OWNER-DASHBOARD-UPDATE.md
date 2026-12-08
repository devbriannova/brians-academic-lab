# Owner dashboard and profile update

## Included in this update
- Account display names no longer show `unknown`, `null`, or `undefined`. The designated owner falls back to **Dev Brian**; other signed-in users fall back to Customer.
- Customer portal → Profile includes an editable account display name. Administrators can also edit their personal name here.
- Administrator dashboard → **My public profile** exposes the existing portrait crop/upload editor, public name, bio, Instagram, X and email.
- Instagram: **_.encrypted_soul**; X: **devbriann**. Links appear in the footer and founder profile.
- The administrator overview has animated KPI cards, daily order trend, weekly orders, weekly customer growth, monthly activity, status mix and requested-service totals. Empty data remains zero: no sample orders or reviews are published.
- Orders and notification timelines receive updated workspace styling. Reduced-motion settings are respected.
- An owner-access activation button retries server-side provisioning. It does not grant roles in the browser and works only for the verified designated owner.
- Backend errors explain that deployment and indexes may need attention instead of just showing Internal.
- Seeding now fills missing public settings fields without overwriting existing prices, portrait or settings. This also handles the partial settings document created by owner provisioning.

## Required deployment — this ZIP does not deploy itself
Netlify serves the frontend only. A Firestore database existing is not enough: the catalogue must be seeded and backend functions, rules and indexes deployed.

Use the deployment instructions in FIREBASE-SETUP.md and NETLIFY-SETUP.md. In an authenticated Cloud Shell, from the extracted project folder, the core steps are:

```bash
npm ci
npm ci --prefix functions
firebase use academic-lab
firebase deploy --only functions,firestore:rules,firestore:indexes,storage
GOOGLE_CLOUD_PROJECT=academic-lab npm run seed
GOOGLE_CLOUD_PROJECT=academic-lab node scripts/seed.mjs owner
npm run build
```

The owner seed action requires the designated Firebase Auth account to already exist and have a verified email. See the existing setup guide for application-default credentials and provider/App Check configuration. The web app's public Firebase configuration is not a server credential.

Then redeploy this frontend to Netlify. Sign out and back in as **devbriannova@gmail.com** to refresh role claims, or use Activate owner access. Open `#/admin?tab=profile` to publish your real portrait and profile. Allow indexes to finish building before retrying order lists.

Confirm in Firestore: ten documents in services, plus public/settings and public/content. Do not add fake customers or orders to populate charts.

## Analytics scope and limitations
- Trend queries use the ISO-string createdAt format written by the existing backend.
- Daily: 14 calendar days. Weekly: eight rolling seven-day periods. Monthly: three calendar months, restricted to records from the last 90 days; the oldest month can be partial.
- Status mix and most-requested services reflect orders created in the last 90 days. All-time KPI counts are separate.
- Customer growth counts Firestore customer records, not all Firebase Auth sign-ups. It is labelled customer registration/activity and may differ from Authentication totals.
- Data is loaded when the overview opens; it is not a realtime listener. Reopen the overview to refresh.
- Existing draft-policy launch guards are preserved. Ordering remains blocked until the existing legal-approval requirements are satisfied.

## Verification in this round
- Production frontend build passed; Node syntax checks passed for frontend and functions.
- 47 existing unit/source tests passed after installing backend dependencies.
- 31 browser checks passed with a **mock backend**, including owner-name fallback, administrator personal-name editing, portrait input, social handles, monthly panel and overflow checks at 360/390/768/1440px.
- Desktop overview, portrait editor and mobile overview screenshots were inspected for visible layout defects. No mock backend or fake records are included in the delivered app.
- Live Firebase functions, Google OAuth, App Check, uploads, database indexes and real customer order flows were **not verified** in this round. Production deployment is still required. Earlier verification counts in historical docs are not a substitute for these checks.
