# Architecture and maintenance guide

## Technology choices

The frontend uses semantic HTML, CSS and modular JavaScript with Vite; no React runtime is needed. Firebase Authentication, Firestore, Storage and callable Cloud Functions provide the backend. Hash-based client routing works on static hosting without a server-rendering layer.

The dark-first design system is in `src/styles.css`, with light-theme overrides, responsive breakpoints, keyboard focus and reduced-motion support. Lucide provides consistent icons. Google Fonts are optional external typography; system-font fallbacks remain usable when the network blocks them.

## Modules

| Module | Responsibility |
|---|---|
| `src/catalog.js` | Brand defaults, exactly ten seed services, customer validation, currency and WhatsApp formatting |
| `src/firebase.js` | Firebase/App Check initialization, Auth methods, public database reads, callable API and resumable uploads |
| `src/main.js` | Page templates, shared shell, route changes, accessible feedback, form workflows and dashboard controllers |
| `functions/validation.js` | Authoritative input, amount, date, filename and document-format validation |
| `functions/index.js` | Authorized transactions, private tracking, uploads/downloads, staff management and cleanup |
| `scripts/seed.mjs` | Operator-only catalogue seeding and administrator claim provisioning |
| Security rules and indexes | Database isolation, upload reservations, query support |
| `test/` | Unit, security-rule, callable-flow and browser regression checks |

Source is readable and formatted. Page rendering is centralized in the frontend controller for this release. As the platform expands, extract page renderers and dashboard controllers into dedicated modules before adding more complexity. Treat the Firebase adapter and server validation as the integration boundaries.

## Data model

| Collection | Data | Browser access |
|---|---|---|
| `services` | Scope, availability, starting/fixed rates, quote option and delivery text | Public reads; writes through staff callable |
| `public` | Business settings and visible website copy | Public reads of settings/content; validated staff writes |
| `drafts` | Temporary owner-bound order input, file reservations and retry credential | No direct reads/writes |
| `uploads` | Server-created file reservation, status and validated generation | No direct reads/writes |
| `orders` | Owner UID, reference, scope, pricing snapshot, status, payment record, files and customer updates | Owner/staff reads; server-only writes |
| `orders/{id}/history` | Status history, staff actor, quotations and private notes | Staff-only reads |
| `references` | Unpredictable reference → order ID mapping | No direct reads/writes |
| `customers` | Contact record and ordering-suspension state | Own/staff reads; staff callable mutations |
| `rateLimits` | Expiring per-UID and hashed-IP counters | Server only |
| `audit` | Service, customer and settings changes | Server only; operator inspection |

Storage uses `orders/{uid}/{orderId}/{fileId}`. Original filenames are metadata, not paths. Uploads require matching reservations and private drafts. No browser can directly download or overwrite an object. The backend authorizes each short-lived signed download.

## Order transaction

1. Customer-side validation produces a review, not a receipt.
2. Firebase creates or uses the customer's Auth identity.
3. A callable validates scope, dates, pricing option, availability and suspension, then creates a private draft.
4. Files receive server reservations, upload with progress and undergo server size/signature/container checks.
5. Submission rechecks the service and commits the order, reference mapping, customer record and first history record in one Firestore transaction.
6. Only the confirmed callable response produces the receipt. Retrying the same draft is idempotent.
7. Staff updates use optimistic version checking and atomically store the public update and private history.

Guest tracking uses a separate 192-bit verification code and returns a limited view. Signed-in dashboards access full orders by UID. Creating an account while still using the guest session links that identity; logging into a different existing account does not transfer orders.

## Pricing

Seed prices exist only as defaults for the unconnected preview and trusted first-time seeding. The connected frontend reads rates from Firestore. Staff edits persist through the backend. Each order records a server-side pricing snapshot; a staff-confirmed quotation is separate from an indicative starting price.

Currency is KSh. Amounts are integer shillings in this version. Fixed pricing is a defined-scope request and still requires scope confirmation. Payment status is a manual record, not payment-gateway verification.

## Extension plan

1. Add a managed malware-scanning/quarantine pipeline and approved deletion/retention operations.
2. Add payment reconciliation or M-Pesa through backend-only credentials and verified webhook handling.
3. Add transactional notifications with explicit consent, delivery logs and retry queues.
4. Add verified review publishing and consent records before replacing placeholders.
5. Add staff MFA/revocation checks, narrowly scoped roles and an audit-export workflow.
6. Add automated backup/restore and production monitoring before scaling nationally.

These are future extensions, not functionality claimed by this release.
