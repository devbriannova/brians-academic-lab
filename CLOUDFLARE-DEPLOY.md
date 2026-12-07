# Cloudflare deployment repair

## What failed

Vite compiled successfully. Wrangler uploaded assets but Cloudflare rejected the old catch-all `_redirects` rule with error 100324 (infinite loop). That does not establish that the new Worker version was published.

## Apply this package to your connected Git repository

1. Replace project source/configuration files with this version. Keep the original plain `vite.config.js` supplied here; do not retain the failed auto-setup's Cloudflare Vite-plugin import.
2. **Delete `public/_redirects` from the repository.** Extracting a ZIP on top of old files does not delete files that the new ZIP omits. Remove old `dist` and `.wrangler` generated files as well; do not commit them.
3. Commit `wrangler.jsonc`, `package.json`, `package-lock.json` and the public-only `.env.production`. Check that the Cloudflare project root is the folder containing `package.json`.
4. For the existing Worker named **brians-academic-lab**, use build command **`npm run build`** and deploy command **`npx wrangler deploy`** (or **`npm run deploy`**). Do not add a second custom build inside the deploy command.
5. Check Cloudflare build-time environment variables for stale overrides of the public Firebase settings. Vite bakes `VITE_` values into the frontend at build time; runtime Worker variables do not repair an already-built frontend.
6. Redeploy. A successful version publication is required; the local dry-run is not proof of publication.

## Why this configuration works

Wrangler is pinned and explicitly serves `dist` as static assets. The native `single-page-application` fallback replaces the rejected rewrite. Firebase remains a separate backend: no Firebase Functions are deployed by Wrangler.

## Launch checks still required

Authorize the actual host in Firebase Auth and reCAPTCHA Enterprise/App Check, deploy Firebase functions/rules/indexes, seed live service data, configure real business contacts/prices and approve the policy drafts. Ordering remains blocked by the draft guard. Analytics is still disabled.

All included `.env.production` and `.env.local` settings are public browser configuration, not administrator credentials. If you regenerate `.env.local` later, synchronize `.env.production` or the Cloudflare build variables before rebuilding. Never commit service-account credentials or other secrets.
