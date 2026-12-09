# Current release: Owner Workspace 2

Read **LAUNCH-NOW.md** first. It describes the new resilient dashboard, explicit portrait controls, safe initialization and exact deployment steps. Historical verification counts and older setup notes below do not establish this release is live.

# Current owner/profile update

See **OWNER-DASHBOARD-UPDATE.md** for the latest changes, required backend deployment and this round's actual verification results. Earlier counts below are historical.

# Latest update: service button, WhatsApp and connection diagnostics

## What changed
- Removed the editable-prices wording from customer-facing notices and the selected-service summary. Admin price editing still works; KSh values are unchanged.
- Replaced the homepage notice beneath the featured cards with a prominent **View all services** button.
- Shortened WhatsApp to one greeting, sender name, website source, service/request and thanks. No repetitive generic introduction or request for next steps.
- Added an editable message preview, direct Open WhatsApp / WhatsApp Web links and Copy message. Guest names remain blank; signed-in names are used where available. The site does not send messages silently.
- WhatsApp text is URL-encoded once, including emojis, ampersands, percent signs and line breaks. Clipboard copy preserves the same Unicode message. A browser without clipboard permission selects the text for manual copy. The final WhatsApp client can still alter text; this package does not claim to control its behaviour.
- Catalogue loading now uses server reads rather than treating cached documents as proof of a live connection. A 15-second bound prevents indefinite loading. Failure details distinguish network problems, denied access and missing seed records. Production order guards remain intact.

## Why the warning appears
The previous code combined three reads: `/services`, `/public/settings` and `/public/content`. It required exactly ten services and both public documents. Any failed read, missing document or incomplete catalogue produced the same generic warning. A Netlify frontend deploy does **not** deploy Firestore rules, create its database or seed those records.

The supplied browser project is **academic-lab**. No live URL or authorized cloud access was supplied, so the exact failure on your deployment has not been verified or repaired remotely. Do not remove security rules or App Check to make the banner disappear.

1. Open the new **Connection details** below the warning and inspect the Firebase error in the browser console.
2. In the correct Firebase project, confirm Cloud Firestore exists and there are ten service records plus `public/settings` and `public/content`.
3. If records are missing, on your own machine use trusted operator credentials and run:

```bash
gcloud auth application-default login
export GCLOUD_PROJECT=academic-lab
npm run seed -- seed
```

The seed script creates missing records while preserving existing prices and settings. Never send or commit private credentials.

4. If access is denied, deploy the supplied Firestore rules to the correct project with an authorized operator. Check App Check Enterprise registration and allowed hostnames. The supplied rules permit public reads only for service records and the named public documents, not public writes or private customer data.
5. For connection failures, inspect network errors, project settings and browser extensions/network restrictions. Verify your Netlify environment does not contain partial or stale Firebase overrides or emulator/disable flags.
6. Redeploy the included `dist` or rebuild the source. Retry the connection. Google authorized-domain configuration alone does not seed Firestore or solve database permission failures.

## Verification scope for this round
- Production build and JavaScript syntax checks passed.
- 18 focused unit/source checks and 20 browser checks passed.
- Desktop/mobile CTA and message-preview renders inspected.
- Emoji strings were decoded from both final link destinations and compared exactly with the textarea. Edited text and clipboard copy were also checked.
- All external network requests were blocked in browser tests. Actual WhatsApp receipt, live Firebase, live Google OAuth and cloud deployment were not tested. Earlier 241-check totals belong to the preceding release, not this round; the complete emulator suite was not rerun here.
- No backend code, prices, portraits, reviews, services or owner identity were replaced. Updated frontend build is included; existing functions still need to be deployed as described in NETLIFY-SETUP.md for photo uploads.
