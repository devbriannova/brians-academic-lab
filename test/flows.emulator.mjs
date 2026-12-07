import { getStorage as getStorageAdmin } from "firebase-admin/storage";
import assert from "node:assert/strict";
import { initializeApp as initAdmin } from "firebase-admin/app";
import { getFirestore as adminDb } from "firebase-admin/firestore";
import { getAuth as adminAuth } from "firebase-admin/auth";
import { initializeApp, deleteApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  signInAnonymously,
  EmailAuthProvider,
  linkWithCredential,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
} from "firebase/auth";
import {
  getFunctions,
  connectFunctionsEmulator,
  httpsCallable,
} from "firebase/functions";
import {
  getStorage,
  connectStorageEmulator,
  ref,
  uploadBytes,
} from "firebase/storage";
import { INITIAL_SERVICES, BRAND, INITIAL_CONTENT } from "../src/catalog.js";
const projectId = "demo-digital-lab";
if (
  !process.env.FIRESTORE_EMULATOR_HOST ||
  !process.env.FIREBASE_AUTH_EMULATOR_HOST
)
  throw new Error("This test requires local emulators.");
delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
initAdmin({ projectId, storageBucket: projectId + ".appspot.com" });
const db = adminDb();
const batch = db.batch();
for (const { id, ...data } of INITIAL_SERVICES)
  batch.set(db.doc("services/" + id), data);
batch.set(db.doc("public/settings"), BRAND);
batch.set(db.doc("public/content"), INITIAL_CONTENT);
await batch.commit();
function client(name) {
  const app = initializeApp(
    {
      projectId,
      apiKey: "demo-key",
      authDomain: projectId + ".firebaseapp.com",
      storageBucket: projectId + ".appspot.com",
      appId: "demo-app",
    },
    name,
  );
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const fns = getFunctions(app, "europe-west1");
  connectFunctionsEmulator(fns, "127.0.0.1", 5001);
  const storage = getStorage(app);
  connectStorageEmulator(storage, "127.0.0.1", 9199);
  return {
    app,
    auth,
    storage,
    call: async (n, d = {}) => (await httpsCallable(fns, n)(d)).data,
  };
}
const alice = client("alice-flow"),
  bob = client("bob-flow"),
  staff = client("staff-flow");
let passed = 0;
function check(name, condition) {
  assert.ok(condition, name);
  passed++;
  console.log("PASS " + name);
}
async function denied(name, fn, code) {
  try {
    await fn();
    assert.fail(name + " unexpectedly allowed");
  } catch (e) {
    if (code) assert.equal(e.code, code, name);
    else assert.ok(e.code, name);
    passed++;
    console.log("PASS " + name);
  }
}
await Promise.all([
  signInAnonymously(alice.auth),
  signInAnonymously(bob.auth),
  signInAnonymously(staff.auth),
]);
check(
  "Anonymous authentication yields different customer identities",
  alice.auth.currentUser.uid !== bob.auth.currentUser.uid,
);
const uid = alice.auth.currentUser.uid;
const input = {
  serviceId: "cv-creation",
  fullName: "Emulator Customer",
  phone: "+254700000000",
  email: "",
  requirements:
    "Format my own original CV with consistent headings and spacing.",
  deliveryDate: "2099-01-01",
  pricingMode: "quote",
  consent: true,
  policyVersion: "2026-12-07-draft-v2",
};
await denied(
  "Invalid order input rejected on server",
  () => alice.call("createOrderDraft", { ...input, consent: false }),
  "functions/invalid-argument",
);
const draft = await alice.call("createOrderDraft", input);
check("Server creates private draft", Boolean(draft.orderId));
await denied(
  "Another customer cannot submit this draft",
  () => bob.call("submitOrder", { orderId: draft.orderId }),
  "functions/not-found",
);
const file = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF");
const reservation = await alice.call("prepareUpload", {
  orderId: draft.orderId,
  name: "reference.pdf",
  size: file.length,
});
check("Server reserves an allowed file", Boolean(reservation.fileId));
await denied(
  "Submission blocked before file validation",
  () => alice.call("submitOrder", { orderId: draft.orderId }),
  "functions/failed-precondition",
);
await uploadBytes(
  ref(alice.storage, `orders/${uid}/${draft.orderId}/${reservation.fileId}`),
  file,
  { contentType: "application/pdf" },
);
check("Actual storage upload completes", true);
const validation = await alice.call("validateUpload", {
  orderId: draft.orderId,
  fileId: reservation.fileId,
});
check("Server validates uploaded bytes", validation.validated === true);
const receipt = await alice.call("submitOrder", { orderId: draft.orderId });
const persisted = await db.doc("orders/" + draft.orderId).get();
check(
  "Order success corresponds to committed database record",
  persisted.exists && persisted.data().reference === receipt.reference,
);
check(
  "Unique reference and strong tracking code returned",
  /^DBL-\d{8}-[A-F0-9]{16}$/.test(receipt.reference) &&
    receipt.trackingCode.length === 32,
);
const duplicate = await alice.call("submitOrder", { orderId: draft.orderId });
check(
  "Submission retry is idempotent",
  duplicate.reference === receipt.reference,
);
const tracked = await bob.call("trackOrder", {
  reference: receipt.reference,
  trackingCode: receipt.trackingCode,
});
check(
  "Private code allows limited tracking without contact or attachments",
  tracked.limited && !tracked.phone && !tracked.requirements && !tracked.files,
);
await denied(
  "Wrong tracking code cannot reveal order",
  () =>
    bob.call("trackOrder", {
      reference: receipt.reference,
      trackingCode: "wrong-code-".repeat(3),
    }),
  "functions/not-found",
);
await denied(
  "Other customer cannot access full order",
  () => bob.call("getOrder", { orderId: draft.orderId }),
  "functions/not-found",
);
await denied(
  "Ordinary customer cannot use admin functions",
  () => alice.call("adminOverview"),
  "functions/permission-denied",
);
await denied(
  "Ordinary customer cannot update order state",
  () =>
    alice.call("updateOrder", { orderId: draft.orderId, status: "Completed" }),
  "functions/permission-denied",
);
const accountEmail = "customer-flow@example.test",
  password = "Emulator-only-password-2026";
await linkWithCredential(
  alice.auth.currentUser,
  EmailAuthProvider.credential(accountEmail, password),
);
check(
  "Guest order survives account linking",
  alice.auth.currentUser.uid === uid,
);
await signOut(alice.auth);
await signInWithEmailAndPassword(alice.auth, accountEmail, password);
check(
  "Email/password login preserves own-order access",
  (await alice.call("getOrder", { orderId: draft.orderId })).reference ===
    receipt.reference,
);
await sendPasswordResetEmail(alice.auth, accountEmail);
check("Password recovery accepted by Auth emulator", true);
await adminAuth().setCustomUserClaims(staff.auth.currentUser.uid, {
  admin: true,
});
await staff.auth.currentUser.getIdToken(true);
const overview = await staff.call("adminOverview");
check(
  "Backend-issued administrator has overview access",
  overview.total === 1 && overview.pending === 1,
);
await staff.call("updateOrder", {
  orderId: draft.orderId,
  version: 1,
  status: "Accepted",
  paymentStatus: "Awaiting Payment",
  quotedPrice: 800,
  estimatedCompletion: "2099-01-01",
  message: "Scope reviewed. Please confirm the quotation.",
  internalNote: "Internal pricing decision.",
});
const full = await alice.call("getOrder", { orderId: draft.orderId });
check(
  "Customer sees confirmed state, quote and public update",
  full.status === "Accepted" &&
    full.quotedPrice === 800 &&
    full.updates.length === 1,
);
check(
  "Customer response excludes internal notes and tracking hash",
  !JSON.stringify(full).includes("Internal pricing decision.") &&
    !full.trackingHash,
);
await denied(
  "Concurrent stale update rejected",
  () =>
    staff.call("updateOrder", {
      orderId: draft.orderId,
      version: 1,
      status: "In Progress",
      paymentStatus: "Unpaid",
      quotedPrice: 800,
      estimatedCompletion: "",
      message: "A stale edit.",
      internalNote: "",
    }),
  "functions/aborted",
);
const history = await staff.call("orderHistory", { orderId: draft.orderId });
check(
  "Staff audit history contains internal notes",
  history.entries.some((e) => e.internalNote === "Internal pricing decision."),
);
const searches = await staff.call("adminOrders", {
  search: "emulator",
  status: "Accepted",
  sort: "desc",
  cursor: null,
});
check(
  "Admin order search and status filtering work",
  searches.orders.length === 1,
);
await staff.call("saveService", {
  ...INITIAL_SERVICES.find((s) => s.id === "cv-creation"),
  startingPrice: 550,
  fixedPrice: 850,
  placeholder: false,
});
check(
  "Prices updated in database",
  (await db.doc("services/cv-creation").get()).data().startingPrice === 550,
);
await staff.call("saveSettings", {
  ...BRAND,
  whatsapp: "",
  email: "",
  hours: "To be configured",
});
check(
  "Empty business contacts remain empty",
  (await db.doc("public/settings").get()).data().whatsapp === "",
);
await staff.call("saveContent", {
  ...INITIAL_CONTENT,
  why: "A carefully considered approach to digital services.",
});
check(
  "Website content edit persisted",
  (await db.doc("public/content").get()).data().why.startsWith("A carefully"),
);
await staff.call("manageCustomer", { uid, suspended: true });
await denied(
  "Customer suspension enforced on backend",
  () => alice.call("createOrderDraft", input),
  "functions/permission-denied",
);
await staff.call("manageCustomer", { uid, suspended: false });
await denied(
  "Invalid executable filename blocked",
  () =>
    alice.call("prepareUpload", {
      orderId: draft.orderId,
      name: "bad.exe",
      size: 50,
    }),
  "functions/invalid-argument",
);
await denied(
  "Non-owner cannot provision owner access even with request email",
  () =>
    bob.call("provisionOwner", {
      email: "devbriannova@gmail.com",
      email_verified: true,
    }),
  "functions/permission-denied",
);
const ownerClient = client("owner-policy-flow");
const ownerRecord = await adminAuth().createUser({
  email: "devbriannova@gmail.com",
  password: "EmulatorOnlyStrongPassword123!",
  emailVerified: false,
});
await signInWithEmailAndPassword(
  ownerClient.auth,
  "devbriannova@gmail.com",
  "EmulatorOnlyStrongPassword123!",
);
await denied(
  "Unverified owner email cannot provision administration",
  () => ownerClient.call("provisionOwner"),
  "functions/permission-denied",
);
await adminAuth().updateUser(ownerRecord.uid, { emailVerified: true });
await ownerClient.auth.currentUser.getIdToken(true);
await ownerClient.call("provisionOwner");
await ownerClient.auth.currentUser.getIdToken(true);
const ownerClaims = (await ownerClient.auth.currentUser.getIdTokenResult())
  .claims;
check(
  "Verified owner receives server-managed full owner claims",
  ownerClaims.admin === true &&
    ownerClaims.owner === true &&
    ownerClaims.verifiedOwner === true,
);
check(
  "Public owner verification is set only by the provisioning endpoint",
  (await db.doc("public/settings").get()).data().ownerAccountEmail ===
    "devbriannova@gmail.com",
);
await staff.call("saveService", {
  ...INITIAL_SERVICES.find((s) => s.id === "cv-creation"),
  startingPrice: 575,
  fixedPrice: 900,
  rating: 4.5,
  description:
    "Updated CV formatting description from the administrator editor.",
});
const updatedService = (await db.doc("services/cv-creation").get()).data();
check(
  "Price description and honest owner-set service score persist",
  updatedService.startingPrice === 575 &&
    updatedService.rating === 4.5 &&
    updatedService.description.startsWith("Updated CV"),
);
await denied(
  "Out-of-range ratings are rejected server-side",
  () => staff.call("saveService", { ...INITIAL_SERVICES[0], rating: 6 }),
  "functions/invalid-argument",
);
await staff.call("saveSettings", {
  ...BRAND,
  profileName: "Dev Brian",
  profileBio: "Updated founder profile for emulator verification.",
  profilePhotoUrl: "https://example.com/owner.jpg",
  ownerVerified: false,
  ownerAccountEmail: "attacker@example.com",
});
const profile = (await db.doc("public/settings").get()).data();
check(
  "Editable profile saves without letting settings forge or revoke the badge",
  !profile.profilePhotoUrl &&
    profile.ownerVerified === true &&
    profile.ownerAccountEmail === "devbriannova@gmail.com",
);
await staff.call("saveSettings", { ...BRAND, profilePhotoUrl: "javascript:alert(1)" });
check("Settings cannot inject a client-supplied profile image URL", !(await db.doc("public/settings").get()).data().profilePhotoUrl);
await denied("Customers cannot upload a public founder photo", () => alice.call("uploadProfilePhoto", { imageBase64: "eA==" }), "functions/permission-denied");
await denied("Malformed profile images are rejected", () => staff.call("uploadProfilePhoto", { imageBase64: "eA==" }), "functions/invalid-argument");
const { createRequire } = await import("node:module");
const sharp = createRequire(new URL("../functions/package.json", import.meta.url))("sharp");
const syntheticPhoto = await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 88, g: 55, b: 144 } } }).png().toBuffer();
const uploadedPhoto = await staff.call("uploadProfilePhoto", { imageBase64: syntheticPhoto.toString("base64") });
const photoSettings = (await db.doc("public/settings").get()).data();
const storedPhoto = (await getStorageAdmin().bucket().file(photoSettings.profilePhotoPath).download())[0];
const storedMeta = await sharp(storedPhoto).metadata();
check("Profile uploads are decoded resized stripped and stored as square JPEG", storedMeta.width === 640 && storedMeta.height === 640 && storedMeta.format === "jpeg" && !storedMeta.exif && uploadedPhoto.url === photoSettings.profilePhotoUrl);
await staff.call("saveSettings", { ...BRAND, profilePhotoUrl: "" });
check("Saving profile text preserves the uploaded photo", (await db.doc("public/settings").get()).data().profilePhotoUrl === uploadedPhoto.url);
await staff.call("removeProfilePhoto");
check("Removing profile photo clears the public field and stored object", !(await db.doc("public/settings").get()).data().profilePhotoUrl && !(await getStorageAdmin().bucket().file(photoSettings.profilePhotoPath).exists())[0]);
await staff.call("saveSettings", { ...BRAND, profilePhotoUrl: "" });
await deleteApp(ownerClient.app);
console.log(`FLOW_TOTAL=${passed}`);
await Promise.all([
  deleteApp(alice.app),
  deleteApp(bob.app),
  deleteApp(staff.app),
]);
