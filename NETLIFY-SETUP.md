**Latest revision:** See LATEST-UPDATE.md for current WhatsApp behaviour, connection diagnostics and this round’s verification scope. Older entries below describe earlier releases.

# Netlify, Google sign-in and owner setup

## Why the deployed page said “not configured”

The screenshot shows the missing-configuration guard in the registration form. It means the compiled frontend did not receive all its public browser settings. It is not proof that the Firebase project itself is missing. `.env.local` is ignored by Git, so providing values in a ZIP did not guarantee they reached a repository-based Netlify build. An older build, incorrect project root or incomplete Netlify overrides can cause the same symptom; the exact Netlify cause has not been verified without access to the deployed build/settings.

This revision has tracked public configuration in `firebase.web.json` and `src/public-app-config.json`, a public-only `.env.production`, and a frontend fallback to the supplied settings when no Firebase build overrides are present. No administrator credentials are included. Partial Firebase overrides are not silently mixed with another project.

## Deploy this version on Netlify

1. Replace your connected repository’s project files with this version. The Netlify base/root must contain `package.json` and `netlify.toml`.
2. Build command: `npm run build`. Publish directory: `dist`. Node: 24.12+ (Netlify configuration selects Node 24).
3. Remove stale or incomplete Firebase build-time overrides in Netlify, or supply a complete matching set. Do not set `VITE_DISABLE_FIREBASE=true` or enable emulator mode in production. The disable flag is only used by the offline test harness.
4. Clear the Netlify build cache and redeploy. For manual drag-and-drop deployment, publish the contents of this package’s final `dist`, not a prior ZIP’s build or the project source folder.
5. After deployment, distinguish missing configuration from “Live service data is unavailable.” The latter means configuration is present but Firestore is unreachable, denied, or not seeded. Authentication does not require the catalogue to load; orders and admin editing still require their backend.

## Enable Google and other authentication providers

- Firebase Console → Authentication → Sign-in method: enable Google and set its required support email. Also enable Email/Password and Anonymous Authentication for email accounts and guest orders.
- Firebase Console → Authentication → Settings → Authorized domains: add your exact Netlify hostname and any custom domain. Keep the Firebase Auth domain authorized.
- Register the supplied web app with reCAPTCHA **Enterprise** in Firebase App Check. Authorize the final hostnames on the Enterprise key; confirm key type/project. Do not replace it with a v3 provider or publish private credentials.
- Google buttons use the real Firebase popup and redirect methods. Allow popups; the redirect option is a fallback. Some browsers restrict third-party storage for cross-domain Auth redirects, so live mobile testing/custom-auth-domain configuration may still be necessary.
- Firebase Auth can create an account on the first Google sign-in. The Google action requires the terms/privacy acknowledgement even on the login screen. An existing anonymous guest is linked to a new Google identity, preserving that guest’s orders. An already-existing Google account is not silently merged with the guest; the error explains this boundary.
- Google OAuth itself has not been completed against your live account in this environment. Provider enablement, authorized domains, popup permissions and real email delivery need testing on your actual site.

## Owner administration and badge

The designated owner email is **devbriannova@gmail.com**. Deploy the updated Firebase functions before expecting automatic owner provisioning. The `provisionOwner` endpoint checks both the verified Firebase ID-token email and the actual Auth user record, then sets `admin`, `owner` and `verifiedOwner` custom claims and the public owner badge. Request-supplied emails/flags cannot grant privileges. Ordinary customers are denied. The badge means the designated owner account was verified; it is not a claim of government identity or business certification.

Sign in as that email through Google, or verify its email/password account. The app then attempts secure provisioning. A fresh token/sign-out and sign-in may be needed after deployment. If the automatic call fails, confirm deployed functions and App Check. An authorized operator can alternatively run:

```bash
export GCLOUD_PROJECT=academic-lab
npm run seed -- owner
```

This requires trusted operator credentials on your own machine; do not send them or put them into Netlify/frontend settings. Deploy functions/rules/indexes using the owner-authorized Firebase workflow in README.md. Hosting the frontend on Netlify does not deploy Firebase server functions.

## Profile and card editing

- About page and administrator overview show the public founder profile.
- Administrator → Business settings: edit public profile name and bio, then drag a photo onto the upload area or tap to choose. Crop it to a square, zoom, reposition and rotate before saving. No portrait was supplied; an initial is shown until you add your own photo. The server validates and re-encodes the image before storing it; you do not need to paste a URL.
- The owner’s Verified owner badge is server-managed, not an editable checkbox.
- Administrator → Services & prices: edit descriptions, starting/fixed KSh amounts, scope, delivery, availability and optional 0–5 service scores in steps of 0.1.
- Manually entered scores are clearly labeled **Owner-set service score · not customer reviews**. They are not fabricated customer ratings. Leave a score blank to hide it. All saves use admin-checked Firebase functions and server validation/audit records.

## WhatsApp

All enquiry links use **254748950572**. Messages include greetings, emojis and a statement identifying the website as the source. The contact form can add the visitor’s entered name, optional reply email, optional service and message. A signed-in display name personalizes general enquiry links. Guests get a blank Name line to complete in WhatsApp. The contact form prefills the signed-in account name and email; its optional email is clearly labeled as included in the WhatsApp message and can be removed before continuing. Tracking verification codes, uploaded files and authentication tokens are never included. The visitor reviews/sends the message in WhatsApp; the site does not send it silently.

If older Firestore settings have empty contact fields, the supplied defaults are displayed. To explicitly persist the new contact defaults without changing pricing or profile, an authorized operator can run `npm run seed -- contact-defaults` with `GCLOUD_PROJECT=academic-lab`.

## Separate launch restrictions

Draft legal policies still block production orders. Owner verification does not approve policies. Contact/legal particulars, live backend deployment, secure signed downloads, App Check, pricing and policy review remain required. Google Analytics remains disabled. Authentication animations support reduced-motion preferences.

## Required update for drag-and-tap photos

Deploy the updated Firebase functions, including `uploadProfilePhoto` and `removeProfilePhoto`, as well as the new frontend. Run `npm --prefix functions ci` first to install the image-processing dependency. The upload requires a valid administrator claim and production App Check. Images are stored as public founder photos (never private customer attachments), re-encoded to 640 × 640 JPEG, and saved through the admin-checked endpoint. No public write rule is required. Input accepts JPG, PNG and WebP up to 8 MB and 16 megapixels; the cropped upload must be no more than 2 MB. Replacing/removing a saved photo also removes its previous managed object where possible.

The crop editor trims the image edges; it does not edit video. Netlify frontend deployment alone will not activate these new endpoints.
