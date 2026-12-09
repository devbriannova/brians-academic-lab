# Start here — Owner Workspace 2

This release fixes the blank-dashboard behaviour in your supplied ZIP. It does **not** claim that Firebase has been deployed or that live ordering has been verified.

## 1. Put the correct frontend online

For a manual Netlify deployment, upload **dev-brian-digital-lab-netlify-OW2.zip**. It contains the compiled website with index.html at the top level. Do not upload the source ZIP as if it were the published site.

For a Git-connected Netlify site, replace your repository files with the full project, use build command `npm run build`, publish directory `dist`, and redeploy with a cleared cache.

Check the footer: it must say **Build OW2**. If it does not, you are still looking at an older deployment. Refresh the page or clear the old deployment cache. Browser Firebase settings are already included; do not add administrator credentials to Netlify.

## 2. Activate the backend (required for real orders and uploads)

Netlify publishes HTML/CSS/JavaScript only. It does not deploy Firebase functions, rules, indexes or catalogue records.

In your authenticated Google Cloud Shell or trusted deployment machine, extract the full project ZIP, open its project folder, use Node 24+, and run:

```bash
npm ci
npm run deploy:backend
```

The helper targets **academic-lab** and installs backend dependencies, deploys functions/rules/indexes/storage, safely seeds missing catalogue records, provisions the verified owner, and backfills real registered accounts. It stops on the first failed step. It does not approve your legal policies or deploy Netlify.

Prerequisites:
- Your operator account must have Firebase deployment privileges and authenticated application-default credentials for the seed scripts. If the seed step reports missing credentials, complete `gcloud auth application-default login` on your trusted deployment machine and rerun. Never share the credential file or upload it to this site.
- Firebase project must support functions deployment and storage; confirm billing and required APIs in the Console.
- The designated owner Auth account **devbriannova@gmail.com** must exist with its email verified. Google sign-in normally provides verified email. For Email/Password, finish email verification first.
- Register the web app for Firebase App Check with the supplied reCAPTCHA Enterprise setup. Authorize the actual Netlify/custom domain; do not disable App Check as a shortcut.
- Enable the required authentication providers and authorize the deployed domain. See NETLIFY-SETUP.md for the existing provider instructions.
- Wait for deployed Firestore indexes to finish building. The project includes indexes for owner/customer order queries.

No credentials were supplied to this assistant, so this release was not deployed to your project here.

## 3. Your profile photo is now obvious

Sign in as **devbriannova@gmail.com**, then open `#/admin`.

At the very top of the workspace you will see:
- **Upload my profile photo** — opens `#/admin?tab=profile`.
- **Dashboard** — opens your charts.
- **Activate owner access** — refreshes the server-issued owner role.
- **Initialize live catalogue** — safely adds missing services/settings after backend deployment.

Your verified owner workspace and photo editor remain accessible even if provisioning or analytics fails. Opening the interface does not grant a browser-defined role: every private read, upload and publish still requires server authorization.

In the profile editor, select or drop your real JPG/PNG/WebP, then zoom, rotate or reposition the square crop. Edit name/bio and publish. Instagram **_.encrypted_soul**, X **devbriann**, WhatsApp **254748950572** are retained. No portrait, review, customer or order was fabricated.

If publishing fails, the error appears inside the form and your edits/crop remain visible. A successful photo upload followed by a failed bio save can leave the new photo stored; the error explains that partial outcome. Retry the publish operation after fixing the backend.

## 4. Dashboard no longer disappears on one failed request

The dashboard renders immediately with KPI placeholders and six chart panels. Summary and analytics requests are independent. A failed request displays a diagnostic card without replacing the entire dashboard. Unavailable figures are shown as **—**, not fake zeros.

Daily orders/registrations, weekly orders/registrations, monthly paired bars, status mix and most-requested services are based on server data. Account registration counts use Auth-derived creation dates synced to server records, excluding anonymous guests. The deployment helper backfills existing accounts. Charts are snapshots; reopening the overview refreshes them. Daily/weekly/monthly bucketing is consistently UTC, stated here to avoid timezone drift. Monthly/status/demand analytics use the last 90 days, so the oldest calendar month may be partial.

A slow request can no longer overwrite a newly opened profile tab. Background catalogue refresh no longer discards open profile/settings/order forms.

## 5. Do not announce ordering as live until these checks pass

- The new frontend shows **Build OW2**.
- Firebase function deployments complete successfully.
- Firestore contains exactly the ten initial catalogue services plus public/settings and public/content (existing custom prices are preserved).
- The owner can publish a portrait and reload the About page to see it.
- Google/email sign-in is tested on the actual deployed domain.
- Production App Check tokens are accepted.
- Policies in src/policies.json and the backend legal version are reviewed and approved through the existing launch workflow. Draft policies intentionally continue to block production orders. This release does not silently remove that guard.
- Submit one real test request with the owner’s approval, open it in the admin dashboard, publish an update, and confirm the customer can see it.

WhatsApp enquiries remain available while the backend is being activated. They are enquiries, not database orders; the site does not send them automatically.

If an error remains, open Firebase Console → Functions → Logs and inspect the named failing function. A raw internal error alone cannot establish whether the cause is IAM, indexes, App Check, a missing endpoint or another configuration problem.

## Verified in this release

- Production frontend build and syntax checks.
- **55 automated tests**, including eight new backend-handler tests with an in-memory Firestore/Auth harness. These test initialization, authorization, profile-only saves, database-error translation, ISO-date analytics and real registration identity derivation. They are not live Firebase emulator or production tests.
- **62 browser checks** with a controlled Firebase adapter: forced summary/analytics failures, missing role, ordinary-customer access, real canvas crop generation, failed upload retention, dedicated publish calls, slow-request race protection and widths of 360/390/768/1440px.
- Rendered dashboard/profile/mobile layouts inspected.
- Live Google OAuth, deployed function runtime, real Storage upload and actual customer order flow remain unverified until the operator performs the checks above.
