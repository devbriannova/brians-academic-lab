# Current release: Owner Workspace 2

Read **LAUNCH-NOW.md** first. It describes the new resilient dashboard, explicit portrait controls, safe initialization and exact deployment steps. Historical verification counts and older setup notes below do not establish this release is live.

# DEV BRIAN DIGITAL LAB — start here

**Making Everything Clear & Amazing.**

## What you have

A complete frontend and Firebase backend implementation, with a compiled **public-configured build**. This is source code for deployment; it is not a publicly launched business or a connected Firebase account.

### First look

Install Node.js 24 LTS, open a terminal in the extracted project folder, then run:

```bash
npm ci
npm --prefix functions ci
npm run dev
```

Open the localhost address shown in your terminal. Browse the public pages, switch themes, search the ten services and explore the order form. The supplied public Firebase settings are present. Live functionality still depends on console setup, authorized domains and deployment. Production ordering remains disabled until the policies are approved.

## Go live in order

1. **Backend:** Follow README.md to create Firebase, enable Email/Password and Anonymous Authentication, provision Firestore/Storage and configure App Check. Blaze billing is required for the supplied backend. Set budget alerts.
2. **Configuration:** Follow FIREBASE-SETUP.md. The complete public web configuration and public reCAPTCHA Enterprise App Check site key are already applied; confirm the console and deployment prerequisites. Never include a service-account private key in frontend settings.
3. **Deployment:** Deploy functions, database rules, indexes and Storage rules. Seed the service catalogue using the trusted seed script.
4. **Ownership:** Register and verify your owner account, grant its administrator claim with the trusted script, then sign out/in. A normal customer account cannot grant itself access.
5. **Business setup:** In Administrator Dashboard → Services & pricing, confirm the sample KSh rates and scope limits. In Settings, supply the official WhatsApp number, email and business hours. No contact details have been invented.
6. **Policies:** Review the four policy drafts and expanded About copy under `policies/`, and complete `policies/OWNER-APPROVAL.md`. Synchronize the approved version/effective date in the frontend and backend metadata before launch. Production order creation/submission stays blocked while policies are drafts; proposed retention requires real operating procedures.
7. **Frontend:** Build with your real configuration and deploy `dist` to Cloudflare Pages or Firebase Hosting. Authorize the domain in Firebase Auth and App Check.
8. **Acceptance:** Complete the real-project checks in TESTING.md before taking customer orders. In particular, verify email delivery, App Check, private signed downloads, deployed indexes and Android/iPhone behavior.

## Daily business workflow

- Review a Pending request and inspect its requirements safely.
- Confirm the scope, quotation and estimated completion date. Accept only work you can deliver.
- Publish clear customer updates. Keep internal notes in the private staff-history field.
- Move work through Reviewed, Accepted, In Progress, Awaiting Customer and Completed as appropriate. Use Cancelled when rejecting or cancelling a request.
- Record payment status manually. This release does **not** process M-Pesa or other payments.
- Keep customer records and documents only for your approved retention period.

## Important boundaries

- Reviews and customer performance statistics are explicitly marked placeholders.
- Guest tracking uses both a reference and a private tracking code. Customers should save the receipt. WhatsApp messages never include that code.
- In-dashboard updates are notifications; there is no automatic SMS, order-email or push-notification delivery.
- Document signature validation is not antivirus scanning. Use protected devices and add a quarantine/scanning service before higher-risk operation.
- The included preview is a web build, not a double-click standalone HTML file. Serve it using the project commands or a static host.

## Reading guide

- **README.md:** Complete Firebase setup, administrator provisioning and hosting instructions.
- **TESTING.md:** Automated test results, repeatable commands and outstanding launch checks.
- **SECURITY.md:** Access boundaries, document handling and operational security.
- **ARCHITECTURE.md:** Modules, data model and transaction flow.

- **FIREBASE-SETUP.md:** Public settings needed next, local helper and cloud authorization boundary.
- **policies/OWNER-APPROVAL.md:** Business/legal decisions required before publication.
