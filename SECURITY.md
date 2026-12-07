# Security and operational boundaries

## Trust model

- Firebase Authentication identifies both guests (anonymous UIDs) and registered customers. Passwords are managed by Firebase, not stored in application documents.
- The administrator role is an Auth custom claim granted by a trusted operator script. Every privileged callable checks that claim. Hiding UI controls is not the authorization mechanism.
- Firestore rules deny all client writes, including writes from a frontend administrator. Important changes go through validated server actions and transactions.
- Customers can read only their own full order records. Their scoped list must query their UID. Internal history is staff-only; drafts, reference mappings, rate records and audit entries are not directly readable.
- Guest tracking requires an unpredictable reference and a 192-bit private verification code. Only a SHA-256 hash is kept in the final order. A private draft retains the code for idempotent retries and is cleaned after expiry. Tracking returns only status, public updates, quotation and dates, never contact details, requirements or files. Treat the code as a bearer credential; knowledge of the code grants that limited view.
- WhatsApp order enquiries contain the reference, never the private verification code.

## Uploads and downloads

Uploads require an owner-authenticated draft and a server-created file reservation. Storage rules check ownership, exact size, allowed MIME family and expiry. File names are not used as Storage paths. Files are limited to five per request and 12 MB each.

There is no client overwrite, delete or direct-read permission. Server validation checks file sizes, signatures and OOXML contents, including expansion limits and executable/macro archive entries. The server removes persistent Firebase download tokens and forces attachment disposition. Submitted file generations are checked when issuing downloads.

Authorized downloads receive a three-minute signed URL. Anyone holding that URL may download during its short validity: do not share it. Correct production IAM configuration is required and remains a launch test. Never make the bucket public to avoid this setup step.

**Not malware scanning:** signatures are basic format checks, not proof of document safety. Legacy Office macros, embedded PDF actions, sophisticated polyglots and hostile image contents are not comprehensively sanitized. Add a managed scanner/quarantine workflow and safe-document handling before higher-risk operation. Never disable endpoint protection to open a supplied document.

## Abuse prevention

Production callable functions enforce App Check. Local emulator mode omits App Check because it cannot verify production reCAPTCHA, but still verifies Auth and roles. Emulator hosts are localhost only; never deploy emulator mode.

Server-side per-minute UID and hashed-IP rate counters limit draft creation, upload actions, tracking and administrative writes. These are abuse controls, not a complete distributed denial-of-service solution; anonymous identities can be recreated. Configure Firebase/App Check quotas, monitoring, budget alerts and edge protections. Limits are enforced before important actions. Expired counters are periodically removed.

## Integrity and audit

References are generated on the server and reserved in the same transaction as the order. Submission retries reuse the same draft/order ID. Orders have version checks to reject stale admin edits. Closed orders cannot be reopened through the update endpoint. Public updates and private history are recorded together. Quotes and pricing snapshots are stored server-side. Manual payment entries are not transactions or receipts from a payment processor.

Audit entries are stored server-side. There is no independent tamper-evident log or audit-export console in this version; project owners with Admin SDK/IAM access remain privileged. Limit operator access and enable Google Cloud audit logging as appropriate.

## Frontend and headers

User/content-supplied text is HTML-escaped. The UI does not render stored HTML or allow executable content. WhatsApp links are constructed only from validated digits. Download URLs come from an authorized server action and must use HTTPS in production. Inputs have size limits on both frontend and backend.

The Cloudflare header file applies CSP, frame protection, MIME sniffing protection and limited browser permissions. External fonts use Google Fonts; update privacy disclosures if you keep them. Mirror the CSP into Firebase Hosting configuration when using that host. Do not weaken CSP broadly; validate required Firebase/Auth/reCAPTCHA hosts.

Firebase public web config is not a privileged credential. Restrict appropriate API key usage, authorized domains and App Check. Never put Admin SDK credentials, service-account files, OAuth client secrets or reCAPTCHA private keys in `VITE_` values or the source repository.

## Accounts and recovery

Registration sends verification email; the backend does not require verified email to submit an order because optional-email guest ordering is supported. Admin accounts should be verified, use strong passwords and enable appropriate MFA in Firebase/Identity Platform if the owner upgrades this policy. This version does not implement an in-app MFA enrollment flow.

Password recovery is Firebase-managed. Enable email-enumeration protection in the project. Lost guest verification codes require support and independent identity verification; the system never accepts a guessable phone number as the sole recovery credential. There is no automatic account transfer or guest-code reissue tool.

Custom-claim revocation does not invalidate already-issued ID tokens immediately. The trusted script revokes refresh tokens, but server claims may remain valid until ID-token expiry (typically one hour). For urgent staff incidents, disable access at project/IAM level or add a backend revocation check before relying on immediate removal.

## Owner launch responsibilities

- Review dependency advisories and update the pinned baseline deliberately. A successful build does not prove every third-party package is vulnerability-free.
- Verify production rules/indexes, App Check, email deliverability, upload/download IAM, runtime identity, budgets and scheduler behavior.
- Publish a reviewed Kenyan data-protection policy, a submitted-order retention period and a manual export/deletion procedure.
- Draft cleanup handles up to 100 expired drafts and 400 counters per scheduled execution; monitor backlog and increase batching/throughput if demand requires it. Do not configure automatic TTL deletion on drafts before Storage cleanup, or orphan files may remain.
- Set up backups, alerting and an incident-response owner. Separate development and production projects.
- Run real Android/iPhone checks and an independent security review before storing sensitive customer material at scale.

No penetration test, live deployment, malware scanner, legal certification or production IAM verification is claimed by this handoff.

## Dependency advisory snapshot — 7 December 2026

The final `npm audit --omit=dev` reported **zero advisories for the frontend runtime**, and the functions dependency audit reported **zero advisories**. The complete frontend/tooling install still reports **13 moderate advisory entries**, including transitive propagation, in the latest pinned Firebase deployment CLI dependencies (glob/minimatch, OpenTelemetry and uuid). There are no high or critical entries after applying the patched tar override.

These deployment/development dependencies are not shipped in `dist`, but they still matter on an operator's machine. Use the CLI only with trusted local project files, avoid untrusted archives/paths, keep the toolchain isolated, and recheck upstream patches before launch. Do not apply blanket major-version overrides to glob/minimatch: legacy callers can break. The tar override retains the API exercised by the local emulator checks. This is a disclosed tooling limitation, not a claim of an advisory-free full dependency tree.

Use Node.js 24.12+ for the current Firebase client SDK and frontend tooling. The server package is configured separately for Firebase's Node.js 22 runtime.
