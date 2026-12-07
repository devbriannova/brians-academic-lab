# Owner approval checklist — not a legal certification

All four policies are **drafts**. The website shows this status and production order creation/submission is refused by the backend while the policy approval flag is false. Local emulator tests may still submit synthetic requests; customers cannot enable that exception in their request.

## Confirm business identity and contacts

- Full legal name of the operator/entity using the trading name DEV BRIAN DIGITAL LAB.
- Address for service and required contact information. Do not invent an office or publish a home address without considering appropriate advice.
- Official business and privacy email, WhatsApp number, hours and complaint contact.
- Effective date, approved version and who authorized publication.
- Whether ODPC registration or other registration/assessment obligations apply. This package does not claim registration, exemption or certification.

## Make the proposed promises operational

- Approve the pricing scope, deposit/milestone rules, revision allowance, review period and secure final-delivery method for each quote.
- Approve the manual refund process and timeframe, preserving mandatory consumer rights. No blanket non-refundable rule is provided.
- Decide whether the proposed 90-day working-file and 24-month non-essential order-record retention periods are suitable. These are proposals, not statutory periods. Confirm required financial-record retention separately.
- Implement deletion/review procedures for submitted files, accounts, backups and logs. Draft cleanup is not completed-order deletion. Test the deployed scheduler and monitor backlog.
- Record lawful bases, necessary information, processor/subprocessor arrangements and international-transfer safeguards for the selected Firebase/hosting configuration.
- Set up proportionate identity verification for privacy requests, incident handling and legally required responses/notifications.
- Confirm the adult-customer model and arrangements for minors. There is no automated age/parental-consent verification.
- Establish safe document handling, endpoint protection and a scanning/quarantine plan. Format checks are not antivirus scanning.
- If processing business-client personal data, prepare a suitable controller/processor agreement and written instructions.
- Obtain Kenyan legal review, especially of online/remote contract disclosures, cancellation, refund, intellectual-property and data-protection duties.

## Where to edit and publish

1. Edit `src/policies.json`, which drives the website policy pages. Replace draft/review placeholders and make every published statement match the actual business process. The editable Markdown copies under `policies/` must be kept in sync.
2. Keep `meta.approved` false until the review is finished. Do not change it merely to bypass the launch guard.
3. Once approved, replace `meta.status` with an accurate published status, set an ISO effective date (`YYYY-MM-DD`) that is not in the future, set a version with no `draft` label, and set `meta.approved` true.
4. Set the **same version, approval flag and effective date** in `functions/legal-version.json`. Unit tests check synchronization. Deploy the updated functions and rebuild/deploy the frontend together.
5. Archive the final policy text for that version, record owner approval and retain a copy of each accepted quotation. The server stores the terms/privacy version in new orders; older order records are not rewritten.
6. Update the About summary in the administrator dashboard if an existing Firestore catalogue was already seeded. Fresh seeding uses the revised summary; it intentionally preserves existing records.
7. Re-run unit, browser, rules and connected tests. Verify on the actual domain that the published policies are accessible before order review.

The website’s ordinary content editor does not approve legal policies. This release requires controlled source review, matching frontend/backend versions and deployment. Never use source policy approval as evidence that all other launch checks have passed.

## Reference sources for the legal reviewer

- Kenya Law, Data Protection Act, 2019: https://new.kenyalaw.org/akn/ke/act/2019/24/eng@2019-11-15 — consult current consolidated provisions and relevant regulations, including registration, consent/children, retention, international transfers and rights.
- Office of the Data Protection Commissioner, complaint channel: https://www.odpc.go.ke/file-a-complaint — verified as an official complaint channel during drafting.
- Kenya Consumer Protection Act, 2012 — review current mandatory provisions on estimates, quality, disclosure and internet/remote agreements. These drafts deliberately preserve statutory remedies rather than invent a cooling-off period or liability cap.

Prepared 7 December 2026. These references guide review; they do not establish that the operator’s final processing or contract terms comply with every applicable requirement.
