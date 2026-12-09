import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { INITIAL_SERVICES, BRAND, INITIAL_CONTENT } from "../src/catalog.js";
const projectId = process.env.GCLOUD_PROJECT;
if (!projectId)
  throw new Error("Set GCLOUD_PROJECT to your Firebase project ID.");
if (process.env.FIRESTORE_EMULATOR_HOST && !projectId.startsWith("demo-"))
  throw new Error("Use a demo- project ID with emulators.");
initializeApp({ projectId });
const [action, uid] = process.argv.slice(2);
if (action === "admin") {
  if (!uid) throw new Error("Supply the UID of an existing owner account.");
  const auth = getAuth(),
    record = await auth.getUser(uid);
  await auth.setCustomUserClaims(uid, { ...record.customClaims, admin: true });
  console.log(
    "Administrator claim granted. Sign out and sign back in to refresh access.",
  );
} else if (action === "revoke-admin") {
  if (!uid) throw new Error("Supply the staff UID.");
  const auth = getAuth(),
    record = await auth.getUser(uid);
  await auth.setCustomUserClaims(uid, { ...record.customClaims, admin: false });
  await auth.revokeRefreshTokens(uid);
  console.log(
    "Administrator claim removed. Existing ID tokens can remain valid for up to one hour.",
  );
} else if (action === "owner") {
  const email = "devbriannova@gmail.com";
  const auth = getAuth(), record = await auth.getUserByEmail(email);
  if (!record.emailVerified) throw new Error("Verify the designated owner email before granting owner privileges.");
  await auth.setCustomUserClaims(record.uid, { ...record.customClaims, admin: true, owner: true, verifiedOwner: true });
  await getFirestore().doc("public/settings").set({ ownerVerified: true, ownerAccountEmail: email }, { merge: true });
  console.log("Verified owner provisioned. Sign out and sign back in to refresh access.");
} else if (action === "registrations") {
  let pageToken, count = 0;
  do {
    const page = await getAuth().listUsers(1000, pageToken);
    const users = page.users.filter(u => u.email && u.providerData.length);
    for (let i=0; i<users.length; i+=400) {
      const batch = getFirestore().batch();
      users.slice(i,i+400).forEach(u => batch.set(getFirestore().doc(`registrations/${u.uid}`), {createdAt:new Date(u.metadata.creationTime).toISOString(),lastSyncedAt:new Date().toISOString()}, {merge:true}));
      await batch.commit(); count += Math.min(400, users.length-i);
    }
    pageToken = page.pageToken;
  } while (pageToken);
  console.log(`Synced ${count} real registered accounts. Anonymous guests were excluded.`);
} else if (action === "contact-defaults") {
  await getFirestore().doc("public/settings").set({ whatsapp: BRAND.whatsapp, email: BRAND.email }, { merge: true });
  console.log("Owner-supplied contact defaults applied; prices and profile were preserved.");
} else if (!action || action === "seed") {
  const db = getFirestore();
  let created = 0;
  for (const service of INITIAL_SERVICES) {
    const { id, ...data } = service;
    const ref = db.doc(`services/${id}`);
    if (!(await ref.get()).exists) {
      await ref.create(data);
      created++;
    }
  }
  for (const [key, data] of Object.entries({
    settings: BRAND,
    content: INITIAL_CONTENT,
  })) {
    const ref = db.doc(`public/${key}`);
    const snapshot = await ref.get();
    if (!snapshot.exists) await ref.create(data);
    else {
      const existing = snapshot.data();
      const missing = Object.fromEntries(Object.entries(data).filter(([field]) => existing[field] === undefined));
      if (Object.keys(missing).length) await ref.set(missing, { merge: true });
    }
  }
  console.log(
    `Seed complete: ${created} missing services created. Existing business settings and prices were preserved.`,
  );
} else throw new Error("Actions: seed, owner, contact-defaults, admin <UID>, revoke-admin <UID>.");
