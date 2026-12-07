# Firebase configuration handoff

## Current status

The full public Firebase web configuration for **academic-lab** and the public reCAPTCHA Enterprise site key have now been applied to `.env.local` and `.firebaserc`. `firebase.web.json` contains the public web configuration supplied by the owner. The frontend uses Firebase's **ReCaptchaEnterpriseProvider**, matching the supplied `enterprise.js` snippet. There is no need to paste that script into the HTML: the SDK handles it.

This handoff includes a build with your public settings, not a verified live backend. No cloud resources have been provisioned or deployed, no owner account has been authorized, and no real Firebase/App Check request has been verified.

### Still required in your console

- Register this web app under **App Check → reCAPTCHA Enterprise**, using the supplied public site key. Confirm that the Enterprise key is score-based, belongs to the appropriate Google Cloud project and allows your final hostnames. The HTML snippet alone cannot verify those properties.
- Confirm Blaze billing, Firestore/Storage setup, Anonymous and Email/Password Auth, and authorized domains.
- Deploy the server functions/rules/indexes and seed the catalogue with an authorized owner. The frontend/server function region currently remains `europe-west1`; confirm that choice before deployment.
- Complete `policies/OWNER-APPROVAL.md`. Draft policies still block production orders.

Analytics is deliberately **not enabled**. The supplied measurement identifier remains in the public reference JSON but is not initialized by this application; the privacy draft therefore still matches the implementation.

**Never send:** service-account private keys, Google passwords, Firebase login tokens, OAuth secrets, reCAPTCHA secrets, OTPs or payment credentials. The included public values configure browser software but grant no administrative access.

## Included local configuration helper

A helper validates the complete public configuration and writes `.env.local` and `.firebaserc`. It refuses missing/cropped values and recognizable service-account JSON. It makes **no network request** and does not deploy anything.

The supplied configuration is already saved as strict JSON in `firebase.web.json`. To regenerate local settings, run:

```bash
npm run configure:firebase -- firebase.web.json PUBLIC_RECAPTCHA_SITE_KEY
```

Use Node.js 24.12+ and install dependencies first. The helper preserves the supplied `europe-west1` function region. If you choose a different server region, change both the functions/scheduler declarations and the frontend region together. The Storage bucket name must be copied exactly, including its actual `.firebasestorage.app` or `.appspot.com` suffix.

**This is preparation of local files, not proof of a successful live connection.** Policies remain drafts and production order creation/submission is blocked until the policies are approved.

## Work still performed in your authorized Firebase account

1. Create/confirm the project, provision Firestore and Storage, and enable Blaze billing with budget alerts. Billing may be required even if static hosting is free.
2. Enable Email/Password and Anonymous Authentication, password policy and enumeration protection. Configure real verification/reset templates and authorized domains.
3. Register App Check/reCAPTCHA for the final host. Select the reCAPTCHA Enterprise provider in Firebase App Check and register the supplied Enterprise site key; authorize the final frontend domains. Put only the public site key in the frontend. Do not disable App Check enforcement as a shortcut.
4. Review and approve the business policies using `policies/OWNER-APPROVAL.md`. Complete the contact and legal information and implement the proposed operating procedures before promising them.
5. An authorized owner runs Firebase login and deployment on their own machine, as described in README.md. Deploy Firestore rules/indexes, Storage rules and functions.
6. Use trusted operator credentials to seed the catalogue and grant the owner’s Auth custom claim. Do not put these credentials in the browser or the project archive.
7. Set the official contact information, scope descriptions and approved pricing in the administrator dashboard. Seeding preserves existing settings: it does not overwrite an existing About summary.
8. Configure the runtime permissions needed for private signed downloads. Confirm App Check, deployed indexes, file isolation, real email delivery and cleanup execution.
9. Build with the final public settings and deploy to Cloudflare Pages or Firebase Hosting. Verify the final domain and security headers. Complete TESTING.md on the real deployment before taking orders.

The public settings have been applied and the project has been rebuilt. Actual cloud provisioning/deployment still requires an authorized connection or owner-run console/CLI steps; the web configuration alone is not that permission.
