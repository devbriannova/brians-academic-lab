export function catalogueIssue(error) {
  const code = String(error?.code || '');
  if (/permission-denied|unauthenticated/.test(code)) return 'Firebase denied access to the catalogue. The owner needs to check deployed Firestore read rules and App Check registration/enforcement for this domain.';
  if (/unavailable|deadline-exceeded|timeout|network/.test(code)) return 'The site could not reach Firestore. Check your connection, then retry. The owner should also check the Firebase project, database availability, browser network errors and App Check domain configuration.';
  if (/not-seeded/.test(code) || /not seeded/.test(error?.message || '')) return 'Firebase responded, but the required ten service records or public settings/content are missing. The owner must seed the catalogue in the configured project; deploying only the frontend does not create these records.';
  return 'The online catalogue could not load. The owner should inspect the browser console for the Firebase error and confirm the correct project, database, deployed rules and App Check domain configuration.';
}
