import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from "@firebase/rules-unit-testing";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { ref, uploadBytes, getBytes } from "firebase/storage";
import { readFile } from "node:fs/promises";
import test from "node:test";
const env = await initializeTestEnvironment({
  projectId: "demo-digital-lab",
  firestore: {
    host: "127.0.0.1",
    port: 8080,
    rules: await readFile(
      new URL("../firestore.rules", import.meta.url),
      "utf8",
    ),
  },
  storage: {
    host: "127.0.0.1",
    port: 9199,
    rules: await readFile(new URL("../storage.rules", import.meta.url), "utf8"),
  },
});
const alice = env.authenticatedContext("alice"),
  bob = env.authenticatedContext("bob"),
  staff = env.authenticatedContext("staff", { admin: true }),
  guest = env.unauthenticatedContext();
const adb = alice.firestore(),
  bdb = bob.firestore(),
  sdb = staff.firestore(),
  gdb = guest.firestore();
const ast = alice.storage(),
  bst = bob.storage();
await env.withSecurityRulesDisabled(async (c) => {
  const db = c.firestore();
  await setDoc(doc(db, "orders/a"), { uid: "alice", status: "Pending" });
  await setDoc(doc(db, "orders/a/history/h"), { internalNote: "Staff only" });
  await setDoc(doc(db, "services/s"), { name: "Test" });
  await setDoc(doc(db, "public/settings"), { currency: "KSh" });
  await setDoc(doc(db, "drafts/d"), {
    uid: "alice",
    phase: "draft",
    expiresAt: new Date(Date.now() + 3600000),
  });
  await setDoc(doc(db, "uploads/f"), {
    uid: "alice",
    orderId: "d",
    size: 16,
    status: "pending",
  });
});
test("public catalogue and settings readable without authentication", async () => {
  await assertSucceeds(getDoc(doc(gdb, "services/s")));
  await assertSucceeds(getDoc(doc(gdb, "public/settings")));
});
test("owners can read own order, other users and unauthenticated visitors cannot", async () => {
  await assertSucceeds(getDoc(doc(adb, "orders/a")));
  await assertFails(getDoc(doc(bdb, "orders/a")));
  await assertFails(getDoc(doc(gdb, "orders/a")));
});
test("staff can read orders but only backend can mutate them", async () => {
  await assertSucceeds(getDoc(doc(sdb, "orders/a")));
  await assertFails(
    setDoc(doc(sdb, "orders/a"), { uid: "alice", status: "Completed" }),
  );
  await assertFails(
    setDoc(doc(adb, "orders/a"), { uid: "alice", status: "Completed" }),
  );
});
test("staff history and tracking secrets are private", async () => {
  await assertFails(getDoc(doc(adb, "orders/a/history/h")));
  await assertSucceeds(getDoc(doc(sdb, "orders/a/history/h")));
  await assertFails(getDoc(doc(adb, "drafts/d")));
});
test("customers cannot list all orders or forge roles", async () => {
  await assertFails(getDocs(collection(adb, "orders")));
  await assertSucceeds(
    getDocs(query(collection(adb, "orders"), where("uid", "==", "alice"))),
  );
  await assertFails(setDoc(doc(adb, "customers/alice"), { admin: true }));
});
test("catalogue pricing cannot be changed directly even by an administrator", async () => {
  await assertFails(setDoc(doc(adb, "services/s"), { startingPrice: 0 }));
  await assertFails(setDoc(doc(sdb, "services/s"), { startingPrice: 0 }));
});
test("storage rejects another customer, mismatched size and unrestricted paths", async () => {
  await assertFails(
    uploadBytes(ref(bst, "orders/alice/d/f"), new Uint8Array(16), {
      contentType: "application/pdf",
    }),
  );
  await assertFails(
    uploadBytes(ref(ast, "orders/alice/d/f"), new Uint8Array(17), {
      contentType: "application/pdf",
    }),
  );
  await assertFails(
    uploadBytes(ref(ast, "public/bad.exe"), new Uint8Array(16), {
      contentType: "application/octet-stream",
    }),
  );
});
test("reserved size-limited upload works but cannot be overwritten or directly read", async () => {
  const f = ref(ast, "orders/alice/d/f");
  await assertSucceeds(
    uploadBytes(f, new Uint8Array(16), { contentType: "application/pdf" }),
  );
  await assertFails(
    uploadBytes(f, new Uint8Array(16), { contentType: "application/pdf" }),
  );
  await assertFails(getBytes(f));
});
test.after(async () => {
  await env.cleanup();
});
