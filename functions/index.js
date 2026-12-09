const sharp = require("sharp");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldPath } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");
const { OWNER_EMAIL, ownerIdentity, profileUrl, cardRating } = require("./owner-policy");
const { getStorage } = require("firebase-admin/storage");
const {
  randomUUID,
  randomBytes,
  createHash,
  timingSafeEqual,
} = require("node:crypto");
const V = require("./validation");
const { assertPolicyLaunchReady, legal } = require("./legal-policy");
if (process.env.FUNCTIONS_EMULATOR === "true")
  delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
initializeApp();
const db = getFirestore();
const bucket = () => getStorage().bucket();
const options = {
  region: "europe-west1",
  enforceAppCheck: process.env.FUNCTIONS_EMULATOR !== "true",
  maxInstances: 10,
  memory: "256MiB",
  timeoutSeconds: 120,
};
const hash = (s) => createHash("sha256").update(String(s)).digest("hex");
const now = () => new Date().toISOString();
function authenticated(r) {
  if (!r.auth)
    throw new HttpsError(
      "unauthenticated",
      "Sign in or start a guest session.",
    );
  return r.auth.uid;
}
function admin(r) {
  authenticated(r);
  if (r.auth.token.admin !== true)
    throw new HttpsError("permission-denied", "Administrator role required.");
  return r.auth.uid;
}
function id(v) {
  const result = V.text(v, "ID", 1, 100);
  if (!/^[A-Za-z0-9_-]+$/.test(result)) V.fail("Invalid ID.");
  return result;
}
async function limit(r, action, max = 40) {
  const uid = authenticated(r);
  const ip = r.rawRequest.ip || "unknown";
  const minute = Math.floor(Date.now() / 60000);
  const refs = [
    db.doc(`rateLimits/${hash(uid + action + minute)}`),
    db.doc(`rateLimits/${hash(ip + action + minute)}`),
  ];
  await db.runTransaction(async (tx) => {
    const snapshots = await Promise.all(refs.map((ref) => tx.get(ref)));
    if (
      snapshots.some(
        (s, i) => (s.data()?.count || 0) >= (i === 0 ? max : max * 5),
      )
    )
      throw new HttpsError(
        "resource-exhausted",
        "Too many requests. Wait a minute and try again.",
      );
    refs.forEach((ref, i) =>
      tx.set(ref, {
        count: (snapshots[i].data()?.count || 0) + 1,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      }),
    );
  });
}
const call = (handler, role = "user", action = "read", max = 60) =>
  onCall(options, async (r) => {
    try {
      role === "admin" ? admin(r) : authenticated(r);
      await limit(r, action, max);
      return await handler(r);
    } catch (e) {
      if (e instanceof HttpsError) throw e;
      console.error("Digital Lab action failed", {
        action,
        code: e.code,
        message: e.message,
      });
      if (e.code === 9 || e.code === "FAILED_PRECONDITION")
        throw new HttpsError("failed-precondition", "A Firestore index or database setup step is missing. Deploy firestore:indexes and wait for indexes to finish building; check Functions logs for the exact index.");
      if (e.code === 7 || e.code === "PERMISSION_DENIED")
        throw new HttpsError("failed-precondition", "The backend cannot access its database or storage. Check the deployed service account permissions in Google Cloud and Functions logs.");
      throw new HttpsError("internal", "The backend request failed. Check Firebase Functions logs; your local profile edits have not been discarded.");
    }
  });
function safeOrder(o, orderId, limited = false) {
  const keys = [
    "reference",
    "serviceId",
    "serviceName",
    "createdAt",
    "status",
    "paymentStatus",
    "deliveryDate",
    "estimatedCompletion",
    "quotedPrice",
    "pricingMode",
    "updates",
  ];
  if (!limited)
    keys.push(
      "fullName",
      "phone",
      "email",
      "requirements",
      "files",
      "version",
      "uid",
    );
  const result = { id: orderId, limited };
  for (const key of keys) if (o[key] !== undefined) result[key] = o[key];
  return result;
}
async function ownedOrder(r, orderId) {
  const s = await db.doc(`orders/${id(orderId)}`).get();
  if (
    !s.exists ||
    !(s.data().uid === r.auth.uid || r.auth.token.admin === true)
  )
    throw new HttpsError("not-found", "Order not found.");
  return { id: s.id, ...s.data() };
}
function encodeCursor(last) {
  return last
    ? Buffer.from(
        JSON.stringify({ at: last.data().createdAt, id: last.id }),
      ).toString("base64url")
    : null;
}
function decodeCursor(value) {
  if (!value) return null;
  try {
    if (typeof value !== "string" || value.length > 400) throw Error();
    const c = JSON.parse(Buffer.from(value, "base64url").toString());
    if (!/^\d{4}-\d{2}-\d{2}T/.test(c.at) || !c.id) throw Error();
    return [c.at, id(c.id)];
  } catch {
    V.fail("Invalid page cursor.");
  }
}
async function page(query, cursor, direction = "desc", count = 20) {
  let q = query
    .orderBy("createdAt", direction)
    .orderBy(FieldPath.documentId(), "asc");
  const c = decodeCursor(cursor);
  if (c) q = q.startAfter(...c);
  const snap = await q.limit(count + 1).get();
  const docs = snap.docs.slice(0, count);
  return {
    docs,
    nextCursor: snap.size > count ? encodeCursor(docs[docs.length - 1]) : null,
  };
}
exports.provisionOwner = call(async (r) => {
  if (!ownerIdentity(r.auth.token)) throw new HttpsError("permission-denied", "Only the verified designated owner can claim owner administration.");
  const record = await getAuth().getUser(r.auth.uid);
  if (!record.emailVerified || record.email?.toLowerCase() !== OWNER_EMAIL) throw new HttpsError("permission-denied", "Verify the designated owner's email before provisioning.");
  await getAuth().setCustomUserClaims(record.uid, { ...record.customClaims, admin: true, owner: true, verifiedOwner: true });
  await db.runTransaction(async (tx) => {
    tx.set(db.doc("public/settings"), { ownerVerified: true, ownerAccountEmail: OWNER_EMAIL }, { merge: true });
    tx.create(db.collection("audit").doc(), { action: "owner-provision", actor: record.uid, at: now() });
  });
  return { provisioned: true };
}, "user", "owner-provision", 5);
exports.createOrderDraft = call(
  async (r) => {
    assertPolicyLaunchReady();
    const data = V.orderInput(r.data);
    if (r.data.policyVersion !== legal.version)
      throw new HttpsError(
        "failed-precondition",
        "Policies have changed. Review the current policies and start a new request.",
      );
    const serviceRef = db.doc(`services/${id(data.serviceId)}`);
    const customerRef = db.doc(`customers/${r.auth.uid}`);
    const orderId = randomUUID();
    const trackingCode = randomBytes(24).toString("base64url");
    await db.runTransaction(async (tx) => {
      const [service, customer] = await Promise.all([
        tx.get(serviceRef),
        tx.get(customerRef),
      ]);
      if (!service.exists || !service.data().available)
        throw new HttpsError(
          "failed-precondition",
          "This service is unavailable.",
        );
      if (customer.data()?.suspended)
        throw new HttpsError(
          "permission-denied",
          "Ordering is suspended for this account. Contact support.",
        );
      if (data.pricingMode === "fixed" && service.data().fixedPrice == null)
        V.fail("Fixed pricing is not available.");
      if (data.pricingMode === "quote" && !service.data().customQuote)
        V.fail("Custom quotation is not available.");
      tx.create(db.doc(`drafts/${orderId}`), {
        ...data,
        uid: r.auth.uid,
        phase: "draft",
        policyVersion: legal.version,
        trackingCode,
        createdAt: now(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        files: [],
        serviceName: service.data().name,
      });
    });
    return { orderId };
  },
  "user",
  "draft",
  5,
);
async function ownedDraft(r, orderId) {
  const ref = db.doc(`drafts/${id(orderId)}`),
    s = await ref.get();
  if (!s.exists || s.data().uid !== r.auth.uid)
    throw new HttpsError("not-found", "Upload draft not found.");
  if (s.data().phase !== "draft" || s.data().expiresAt.toMillis() < Date.now())
    throw new HttpsError(
      "failed-precondition",
      "This upload draft is closed or expired.",
    );
  return { ref, ...s.data() };
}
exports.prepareUpload = call(
  async (r) => {
    const { name, ext } = V.filename(r.data.name);
    const size = r.data.size;
    if (!Number.isInteger(size) || size < 1 || size > V.MAX_SIZE)
      V.fail("Each file must be 1 byte to 12 MB.");
    const orderId = id(r.data.orderId);
    const result = await db.runTransaction(async (tx) => {
      const draftRef = db.doc(`drafts/${orderId}`),
        s = await tx.get(draftRef);
      if (!s.exists || s.data().uid !== r.auth.uid)
        throw new HttpsError("not-found", "Draft not found.");
      const d = s.data();
      if (d.phase !== "draft" || d.expiresAt.toMillis() < Date.now())
        throw new HttpsError(
          "failed-precondition",
          "Draft is closed or expired.",
        );
      const previous = d.files.find((f) => f.name === name && f.size === size);
      if (previous) return { fileId: previous.id, status: previous.status };
      if (d.files.length >= V.MAX_FILES)
        V.fail("At most five files are allowed.");
      const fileId = randomUUID();
      const f = { id: fileId, name, size, ext, status: "pending" };
      tx.create(db.doc(`uploads/${fileId}`), {
        ...f,
        uid: r.auth.uid,
        orderId,
        expiresAt: d.expiresAt,
      });
      tx.update(draftRef, { files: [...d.files, f] });
      return { fileId, status: "pending" };
    });
    const [uploaded] = await bucket()
      .file(`orders/${r.auth.uid}/${orderId}/${result.fileId}`)
      .exists();
    return { ...result, uploaded };
  },
  "user",
  "upload",
  30,
);
exports.validateUpload = call(
  async (r) => {
    const orderId = id(r.data.orderId),
      fileId = id(r.data.fileId);
    await ownedDraft(r, orderId);
    const ref = db.doc(`uploads/${fileId}`),
      s = await ref.get();
    if (
      !s.exists ||
      s.data().uid !== r.auth.uid ||
      s.data().orderId !== orderId
    )
      throw new HttpsError("not-found", "Upload not found.");
    const f = s.data(),
      object = bucket().file(`orders/${r.auth.uid}/${orderId}/${fileId}`);
    let metadata;
    try {
      [metadata] = await object.getMetadata();
    } catch {
      throw new HttpsError(
        "failed-precondition",
        "File upload has not completed.",
      );
    }
    if (Number(metadata.size) !== f.size || Number(metadata.size) > V.MAX_SIZE)
      V.fail("The uploaded size does not match the selected file.");
    const generation = metadata.generation;
    try {
      const [bytes] = await object.download();
      V.validateBytes(bytes, f.ext);
    } catch (e) {
      await object.delete({ ignoreNotFound: true });
      await db.runTransaction(async (tx) => {
        const draftRef = db.doc(`drafts/${orderId}`),
          draft = await tx.get(draftRef);
        tx.delete(ref);
        if (draft.exists)
          tx.update(draftRef, {
            files: draft.data().files.filter((x) => x.id !== fileId),
          });
      });
      throw e instanceof HttpsError
        ? e
        : new HttpsError("invalid-argument", "File format validation failed.");
    }
    await object.setMetadata({
      metadata: { firebaseStorageDownloadTokens: null },
      contentDisposition: `attachment; filename="${f.name.replace(/["\r\n]/g, "_")}"`,
      cacheControl: "private, no-store",
    });
    await db.runTransaction(async (tx) => {
      const draftRef = db.doc(`drafts/${orderId}`),
        draft = await tx.get(draftRef);
      if (!draft.exists || draft.data().phase !== "draft")
        throw new HttpsError("failed-precondition", "Draft is closed.");
      tx.update(ref, { status: "validated", generation: String(generation) });
      tx.update(draftRef, {
        files: draft
          .data()
          .files.map((x) =>
            x.id === fileId
              ? { ...x, status: "validated", generation: String(generation) }
              : x,
          ),
      });
    });
    return { validated: true };
  },
  "user",
  "validate",
  30,
);
exports.submitOrder = call(
  async (r) => {
    assertPolicyLaunchReady();
    const orderId = id(r.data.orderId);
    const draftRef = db.doc(`drafts/${orderId}`),
      orderRef = db.doc(`orders/${orderId}`);
    return db.runTransaction(async (tx) => {
      const [draft, existing, customer] = await Promise.all([
        tx.get(draftRef),
        tx.get(orderRef),
        tx.get(db.doc(`customers/${r.auth.uid}`)),
      ]);
      if (!draft.exists || draft.data().uid !== r.auth.uid)
        throw new HttpsError("not-found", "Draft not found.");
      const d = draft.data();
      if (existing.exists) {
        if (existing.data().uid !== r.auth.uid)
          throw new HttpsError("permission-denied", "Not your order.");
        return {
          reference: existing.data().reference,
          trackingCode: d.trackingCode,
          serviceId: existing.data().serviceId,
          createdAt: existing.data().createdAt,
          status: existing.data().status,
        };
      }
      if (d.phase !== "draft" || d.expiresAt.toMillis() < Date.now())
        throw new HttpsError(
          "failed-precondition",
          "Draft has expired. Start a new request.",
        );
      if (d.policyVersion !== legal.version)
        throw new HttpsError(
          "failed-precondition",
          "Policies have changed. Start a new request and review the current policies.",
        );
      if (customer.data()?.suspended)
        throw new HttpsError(
          "permission-denied",
          "Ordering is suspended for this account.",
        );
      V.orderInput(d);
      const service = await tx.get(db.doc(`services/${d.serviceId}`));
      if (!service.exists || !service.data().available)
        throw new HttpsError(
          "failed-precondition",
          "This service is no longer available.",
        );
      if (d.pricingMode === "fixed" && service.data().fixedPrice == null)
        V.fail("Fixed pricing is no longer available.");
      if (d.pricingMode === "quote" && !service.data().customQuote)
        V.fail("Custom quotation is no longer available.");
      if (d.files.some((f) => f.status !== "validated"))
        throw new HttpsError(
          "failed-precondition",
          "Upload and validate every selected file before submitting.",
        );
      const uploads = await Promise.all(
        d.files.map((f) => tx.get(db.doc(`uploads/${f.id}`))),
      );
      if (uploads.some((s) => !s.exists || s.data().status !== "validated"))
        throw new HttpsError(
          "failed-precondition",
          "File validation is incomplete.",
        );
      const reference = `DBL-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${randomBytes(8).toString("hex").toUpperCase()}`;
      const referenceRef = db.doc(`references/${reference}`);
      const collision = await tx.get(referenceRef);
      if (collision.exists)
        throw new HttpsError("aborted", "Please retry the submission.");
      const createdAt = now();
      const order = {
        uid: r.auth.uid,
        reference,
        serviceId: d.serviceId,
        serviceName: service.data().name,
        fullName: d.fullName,
        phone: d.phone,
        email: d.email,
        requirements: d.requirements,
        deliveryDate: d.deliveryDate,
        pricingMode: d.pricingMode,
        consentAt: createdAt,
        termsVersion: legal.version,
        privacyNoticeVersion: legal.version,
        createdAt,
        status: "Pending",
        paymentStatus: "Unpaid",
        estimatedCompletion: "",
        quotedPrice: null,
        startingPriceSnapshot: service.data().startingPrice,
        fixedPriceSnapshot: service.data().fixedPrice,
        files: d.files.map(({ id, name, size, ext, generation }) => ({
          id,
          name,
          size,
          ext,
          generation,
        })),
        trackingHash: hash(d.trackingCode),
        updates: [],
        version: 1,
        searchTokens: V.searchTokens(reference, d.fullName, d.phone, d.email),
      };
      tx.create(orderRef, order);
      tx.create(referenceRef, { orderId });
      tx.update(draftRef, { phase: "submitted", reference });
      uploads.forEach((s) => tx.update(s.ref, { status: "attached" }));
      tx.set(
        db.doc(`customers/${r.auth.uid}`),
        {
          uid: r.auth.uid,
          name: d.fullName,
          phone: d.phone,
          email: d.email,
          createdAt: customer.exists ? customer.data().createdAt : createdAt,
          updatedAt: createdAt,
          suspended: customer.data()?.suspended || false,
          searchTokens: V.searchTokens(d.fullName, d.phone, d.email),
        },
        { merge: true },
      );
      tx.create(orderRef.collection("history").doc(), {
        at: createdAt,
        actor: r.auth.uid,
        status: "Pending",
        message: "Request submitted.",
        internalNote: "",
      });
      return {
        reference,
        trackingCode: d.trackingCode,
        serviceId: d.serviceId,
        createdAt,
        status: "Pending",
      };
    });
  },
  "user",
  "submit",
  10,
);
exports.trackOrder = call(
  async (r) => {
    const reference = V.text(
        r.data.reference,
        "Reference",
        10,
        50,
      ).toUpperCase(),
      trackingCode = V.text(r.data.trackingCode, "Verification code", 16, 64);
    const mapping = await db.doc(`references/${reference}`).get();
    let order;
    if (mapping.exists)
      order = await db.doc(`orders/${mapping.data().orderId}`).get();
    const expected = Buffer.from(
        order?.data()?.trackingHash || hash("invalid"),
        "hex",
      ),
      actual = Buffer.from(hash(trackingCode), "hex");
    if (!order?.exists || !timingSafeEqual(expected, actual))
      throw new HttpsError(
        "not-found",
        "No matching order or verification code.",
      );
    return safeOrder(order.data(), order.id, true);
  },
  "user",
  "tracking",
  10,
);
exports.getOrder = call(async (r) => {
  const o = await ownedOrder(r, r.data.orderId);
  return safeOrder(o, o.id);
});
exports.myOrders = call(async (r) => {
  const result = await page(
    db.collection("orders").where("uid", "==", r.auth.uid),
    r.data.cursor,
  );
  return {
    orders: result.docs.map((s) => safeOrder(s.data(), s.id)),
    nextCursor: result.nextCursor,
  };
});
exports.getFileLink = call(
  async (r) => {
    const o = await ownedOrder(r, r.data.orderId),
      fileId = id(r.data.fileId);
    const f = o.files.find((x) => x.id === fileId);
    if (!f) throw new HttpsError("not-found", "Document not found.");
    const object = bucket().file(`orders/${o.uid}/${o.id}/${fileId}`);
    const [metadata] = await object.getMetadata();
    if (f.generation && String(metadata.generation) !== f.generation)
      throw new HttpsError(
        "failed-precondition",
        "Document version does not match the validated file.",
      );
    const [url] = await object.getSignedUrl({
      action: "read",
      expires: Date.now() + 3 * 60 * 1000,
      responseDisposition: `attachment; filename="${f.name.replace(/["\r\n]/g, "_")}"`,
    });
    return { url, expiresInSeconds: 180 };
  },
  "user",
  "download",
  30,
);
exports.adminOverview = call(async () => {
  const collection = db.collection("orders");
  const [total, pending, completed, cancelled, recent] = await Promise.all([
    collection.count().get(),
    collection.where("status", "==", "Pending").count().get(),
    collection.where("status", "==", "Completed").count().get(),
    collection.where("status", "==", "Cancelled").count().get(),
    collection.orderBy("createdAt", "desc").limit(6).get(),
  ]);
  const t = total.data().count,
    c = completed.data().count,
    x = cancelled.data().count,
    p = pending.data().count;
  return {
    total: t,
    pending: p,
    completed: c,
    cancelled: x,
    active: t - p - c - x,
    recent: recent.docs.map((s) => safeOrder(s.data(), s.id)),
  };
}, "admin");
exports.adminAnalytics = call(async () => {
  const DAY = 86400000, since = new Date();
  since.setUTCDate(since.getUTCDate() - 89); since.setUTCHours(0,0,0,0);
  const [ordersSnap, customersSnap, totalOrders, totalCustomers] = await Promise.all([
    db.collection("orders").where("createdAt", ">=", since.toISOString()).get(),
    db.collection("registrations").where("createdAt", ">=", since.toISOString()).get(),
    db.collection("orders").count().get(),
    db.collection("registrations").count().get(),
  ]);
  const stamp = (v) => v?.toDate ? v.toDate() : new Date(v || 0);
  const orders = ordersSnap.docs.map((d) => ({ ...d.data(), when: stamp(d.data().createdAt) })).filter((o) => !Number.isNaN(o.when.getTime()));
  const customers = customersSnap.docs.map((d) => stamp(d.data().createdAt)).filter((d) => !Number.isNaN(d.getTime()));
  const key = (d) => d.toISOString().slice(0, 10);
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setUTCHours(0,0,0,0); d.setUTCDate(d.getUTCDate() - 13 + i); return { day: key(d), orders: 0, customers: 0 }; });
  const dayMap = new Map(days.map((d) => [d.day, d]));
  for (const o of orders) if (dayMap.has(key(o.when))) dayMap.get(key(o.when)).orders++;
  for (const d of customers) if (dayMap.has(key(d))) dayMap.get(key(d)).customers++;
  const weeks = Array.from({ length: 8 }, (_, i) => { const end = new Date(); end.setUTCHours(23,59,59,999); end.setUTCDate(end.getUTCDate() - (7 - i) * 7); const start = new Date(end); start.setUTCDate(start.getUTCDate() - 6); start.setUTCHours(0,0,0,0); return { label: start.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }), orders: 0, customers: 0, start, end }; });
  for (const o of orders) { const w = weeks.find((x) => o.when >= x.start && o.when <= x.end); if (w) w.orders++; }
  for (const d of customers) { const w = weeks.find((x) => d >= x.start && d <= x.end); if (w) w.customers++; }
  const months = Array.from({ length: 3 }, (_, i) => { const d = new Date(); d.setUTCDate(1); d.setUTCHours(0,0,0,0); d.setUTCMonth(d.getUTCMonth() - (2 - i)); return { label: d.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }), orders: 0, customers: 0, month: d.getUTCMonth(), year: d.getUTCFullYear() }; });
  for (const o of orders) { const m = months.find((x) => x.month === o.when.getUTCMonth() && x.year === o.when.getUTCFullYear()); if (m) m.orders++; }
  for (const d of customers) { const m = months.find((x) => x.month === d.getUTCMonth() && x.year === d.getUTCFullYear()); if (m) m.customers++; }
  const serviceCounts = {}, statusCounts = {};
  for (const o of orders) { const name = o.serviceName || o.serviceId || "Unknown"; serviceCounts[name] = (serviceCounts[name] || 0) + 1; statusCounts[o.status] = (statusCounts[o.status] || 0) + 1; }
  const topServices = Object.entries(serviceCounts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, count]) => ({ name, count }));
  const weekAgo = Date.now() - 7 * DAY, monthAgo = Date.now() - 30 * DAY;
  return { days, weeks, months, topServices, statusCounts, totals: { orders: totalOrders.data().count, customers: totalCustomers.data().count, newWeek: customers.filter((d) => d.getTime() >= weekAgo).length, newMonth: customers.filter((d) => d.getTime() >= monthAgo).length, periodOrders: orders.length }, generatedAt: new Date().toISOString() };
}, "admin");
exports.adminOrders = call(async (r) => {
  let q = db.collection("orders");
  if (r.data.status) {
    if (!V.STATUSES.includes(r.data.status)) V.fail("Invalid status.");
    q = q.where("status", "==", r.data.status);
  }
  const search = V.normalize(V.optional(r.data.search, "Search", 60));
  if (search) q = q.where("searchTokens", "array-contains", search);
  const sort = r.data.sort === "asc" ? "asc" : "desc";
  const result = await page(q, r.data.cursor, sort);
  return {
    orders: result.docs.map((s) => safeOrder(s.data(), s.id)),
    nextCursor: result.nextCursor,
  };
}, "admin");
exports.updateOrder = call(
  async (r) => {
    const d = r.data,
      orderId = id(d.orderId);
    if (!V.STATUSES.includes(d.status) || !V.PAYMENTS.includes(d.paymentStatus))
      V.fail("Invalid status.");
    const message = V.text(d.message, "Customer update", 3, 2000),
      internalNote = V.optional(d.internalNote, "Staff note", 2000),
      estimatedCompletion = V.date(
        d.estimatedCompletion,
        "Completion date",
        true,
      ),
      quotedPrice = V.amount(d.quotedPrice, "Quotation", true);
    return db.runTransaction(async (tx) => {
      const ref = db.doc(`orders/${orderId}`),
        s = await tx.get(ref);
      if (!s.exists) throw new HttpsError("not-found", "Order not found.");
      const o = s.data();
      if (d.version !== o.version)
        throw new HttpsError(
          "aborted",
          "This order was updated elsewhere. Reload it before saving.",
        );
      if (
        ["Completed", "Cancelled"].includes(o.status) &&
        d.status !== o.status
      )
        throw new HttpsError(
          "failed-precondition",
          "Closed orders cannot be reopened.",
        );
      if (o.updates.length >= 200)
        throw new HttpsError(
          "failed-precondition",
          "This order has reached its update limit. Contact the owner.",
        );
      const at = now();
      tx.update(ref, {
        status: d.status,
        paymentStatus: d.paymentStatus,
        estimatedCompletion,
        quotedPrice,
        version: o.version + 1,
        updatedAt: at,
        updates: [...o.updates, { message, status: d.status, at }],
      });
      tx.create(ref.collection("history").doc(), {
        actor: r.auth.uid,
        at,
        status: d.status,
        paymentStatus: d.paymentStatus,
        quotedPrice,
        estimatedCompletion,
        message,
        internalNote,
      });
      return { updated: true };
    });
  },
  "admin",
  "admin-write",
  30,
);
exports.orderHistory = call(async (r) => {
  await ownedOrder(r, r.data.orderId);
  const entries = await db
    .collection(`orders/${id(r.data.orderId)}/history`)
    .orderBy("at", "desc")
    .limit(201)
    .get();
  return { entries: entries.docs.map((s) => s.data()) };
}, "admin");
exports.adminCustomers = call(async (r) => {
  let q = db.collection("customers");
  const search = V.normalize(V.optional(r.data.search, "Search", 60));
  if (search) q = q.where("searchTokens", "array-contains", search);
  const result = await page(q, r.data.cursor);
  return {
    customers: result.docs.map((s) => {
      const { searchTokens, ...data } = s.data();
      return { id: s.id, ...data };
    }),
    nextCursor: result.nextCursor,
  };
}, "admin");
exports.manageCustomer = call(
  async (r) => {
    const uid = id(r.data.uid),
      suspended = V.bool(r.data.suspended, "Suspended");
    const ref = db.doc(`customers/${uid}`);
    await db.runTransaction(async (tx) => {
      if (!(await tx.get(ref)).exists)
        throw new HttpsError("not-found", "Customer not found.");
      tx.update(ref, { suspended, updatedAt: now() });
      tx.create(db.collection("audit").doc(), {
        action: "customer-suspension",
        actor: r.auth.uid,
        uid,
        suspended,
        at: now(),
      });
    });
    return { updated: true };
  },
  "admin",
  "admin-write",
  30,
);
exports.saveService = call(
  async (r) => {
    const d = r.data,
      serviceId = id(d.id);
    let rating;
    try { rating = cardRating(d.rating); } catch (e) { V.fail(e.message); }
    const update = {
      description: V.text(d.description, "Description", 10, 1000),
      startingPrice: V.amount(d.startingPrice, "Starting price"),
      fixedPrice: V.amount(d.fixedPrice, "Fixed price", true),
      priceDescription: V.text(d.priceDescription, "Price description", 3, 500),
      deliveryTime: V.text(d.deliveryTime, "Delivery time", 3, 120),
      available: V.bool(d.available, "Availability"),
      customQuote: V.bool(d.customQuote, "Custom quote"),
      placeholder: V.bool(d.placeholder, "Placeholder"),
      rating,
      ratingLabel: "Owner-set service score",
    };
    if (update.fixedPrice === null && !update.customQuote)
      V.fail("Enable at least one pricing option.");
    if (update.fixedPrice !== null && update.fixedPrice < update.startingPrice)
      V.fail("Fixed price cannot be lower than the starting price.");
    await db.runTransaction(async (tx) => {
      const ref = db.doc(`services/${serviceId}`);
      if (!(await tx.get(ref)).exists)
        throw new HttpsError("not-found", "Service not found.");
      tx.update(ref, update);
      tx.create(db.collection("audit").doc(), {
        action: "service-edit",
        actor: r.auth.uid,
        serviceId,
        at: now(),
        update,
      });
    });
    return { saved: true };
  },
  "admin",
  "admin-write",
  30,
);
async function publicWrite(r, key, data) {
  await db.runTransaction(async (tx) => {
    tx.set(db.doc(`public/${key}`), data, { merge: true });
    tx.create(db.collection("audit").doc(), {
      action: `${key}-edit`,
      actor: r.auth.uid,
      at: now(),
      data,
    });
  });
  return { saved: true };
}
exports.saveContent = call(
  async (r) =>
    publicWrite(r, "content", {
      heroHeadline: V.text(r.data.heroHeadline, "Headline", 5, 160),
      heroDescription: V.text(r.data.heroDescription, "Description", 10, 600),
      about: V.text(r.data.about, "About", 20, 3000),
      why: V.text(r.data.why, "Why choose us", 10, 1000),
    }),
  "admin",
  "admin-write",
  30,
);
exports.saveSettings = call(
  async (r) => {
    const d = r.data,
      whatsapp = V.optional(d.whatsapp, "WhatsApp", 20);
    if (whatsapp && !/^\+?[1-9][0-9]{7,14}$/.test(whatsapp))
      V.fail("WhatsApp must be an international number with 8–15 digits.");
    const currentSettings = (await db.doc("public/settings").get()).data() || {};
    const photo = currentSettings.profilePhotoUrl || "";
    return publicWrite(r, "settings", {
      name: V.text(d.name, "Business name", 3, 120),
      owner: V.text(d.owner, "Owner", 2, 120),
      tagline: V.text(d.tagline, "Tagline", 5, 160),
      location: V.text(d.location, "Location", 2, 120),
      whatsapp,
      email: V.email(d.email),
      hours: V.optional(d.hours, "Business hours", 200),
      currency: "KSh",
      profileName: V.optional(d.profileName, "Profile name", 120) || V.text(d.owner, "Owner", 2, 120),
      profilePhotoUrl: photo,
      profileBio: V.optional(d.profileBio, "Profile bio", 1000),
      instagram: V.optional(d.instagram, "Instagram", 80),
      twitter: V.optional(d.twitter, "X handle", 80),
    });
  },
  "admin",
  "admin-write",
  30,
);

exports.syncRegistration = call(async r => {
  const record = await getAuth().getUser(r.auth.uid);
  if (!record.email || !record.providerData.length) return { synced: false };
  await db.doc(`registrations/${record.uid}`).set({
    createdAt: new Date(record.metadata.creationTime).toISOString(),
    lastSyncedAt: now(),
  }, {merge:true});
  return {synced:true};
}, "user", "registration-sync", 10);
exports.initializeSite = call(async () => {
  const initial = require("./initial-catalog.json");
  let createdServices = 0;
  await db.runTransaction(async tx => {
    createdServices = 0;
    const refs = initial.services.map(s => db.doc(`services/${s.id}`));
    const publicRefs = [db.doc("public/settings"), db.doc("public/content")];
    const all = await Promise.all([...refs, ...publicRefs].map(ref => tx.get(ref)));
    refs.forEach((ref, i) => { if (!all[i].exists) { const {id, ...data} = initial.services[i]; tx.create(ref, data); createdServices++; } });
    [initial.settings, initial.content].forEach((defaults, i) => {
      const existing = all[refs.length + i].data() || {};
      const missing = Object.fromEntries(Object.entries(defaults).filter(([k]) => existing[k] === undefined));
      if (Object.keys(missing).length) tx.set(publicRefs[i], missing, {merge:true});
    });
  });
  return { initialized: true, createdServices };
}, "admin", "site-initialize", 5);
exports.savePublicProfile = call(async r => {
  const d = r.data;
  const handle = (value, label, pattern) => { const v = V.optional(value, label, 80).replace(/^@/, ""); if (v && !pattern.test(v)) V.fail(`Enter a valid ${label} handle, not a URL.`); return v; };
  return publicWrite(r, "settings", {
    profileName: V.text(d.profileName, "Public name", 2, 120),
    profileBio: V.optional(d.profileBio, "Bio", 1000),
    email: V.email(d.email),
    instagram: handle(d.instagram, "Instagram", /^[A-Za-z0-9._]{1,30}$/),
    twitter: handle(d.twitter, "X", /^[A-Za-z0-9_]{1,15}$/),
  });
}, "admin", "profile-publish", 20);
exports.uploadProfilePhoto = call(async (r) => {
  const value = r.data?.imageBase64;
  if (typeof value !== "string" || !value.length || value.length > 2800000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value))
    V.fail("Choose a valid profile photo up to 2 MB after cropping.");
  const bytes = Buffer.from(value, "base64");
  if (bytes.length > 2 * 1024 * 1024) V.fail("The cropped photo is too large.");
  let image;
  try {
    const metadata = await sharp(bytes, { limitInputPixels: 16000000 }).metadata();
    if (!["jpeg", "png", "webp"].includes(metadata.format) || (metadata.pages || 1) > 1)
      V.fail("Use a static JPG, PNG or WebP photo.");
    image = await sharp(bytes, { limitInputPixels: 16000000 }).rotate().resize(640, 640, { fit: "cover" }).jpeg({ quality: 88 }).toBuffer();
  } catch (error) { V.fail("The image could not be decoded. Choose a static JPG, PNG or WebP photo."); }
  const token = randomUUID();
  const path = `profiles/${randomUUID()}.jpg`;
  const file = bucket().file(path);
  await file.save(image, { resumable: false, metadata: { contentType: "image/jpeg", cacheControl: "public,max-age=31536000,immutable", metadata: { firebaseStorageDownloadTokens: token } } });
  const host = "https:" + "//firebasestorage.googleapis.com";
  const url = `${host}/v0/b/${encodeURIComponent(bucket().name)}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
  const previous = (await db.doc("public/settings").get()).data()?.profilePhotoPath;
  try { await publicWrite(r, "settings", { profilePhotoUrl: url, profilePhotoPath: path }); }
  catch (error) { await file.delete().catch(() => {}); throw error; }
  if (typeof previous === "string" && /^profiles\/[a-zA-Z0-9-]+\.jpg$/.test(previous)) await bucket().file(previous).delete().catch(() => {});
  return { url };
}, "admin", "profile-upload", 10);
exports.removeProfilePhoto = call(async (r) => {
  const previous = (await db.doc("public/settings").get()).data()?.profilePhotoPath;
  await publicWrite(r, "settings", { profilePhotoUrl: "", profilePhotoPath: "" });
  if (typeof previous === "string" && /^profiles\/[a-zA-Z0-9-]+\.jpg$/.test(previous)) await bucket().file(previous).delete().catch(() => {});
  return { removed: true };
}, "admin", "profile-upload", 10);

exports.cleanupExpiredDrafts = onSchedule(
  { schedule: "every 6 hours", region: "europe-west1", maxInstances: 1 },
  async () => {
    const expired = await db
      .collection("drafts")
      .where("expiresAt", "<", new Date())
      .limit(100)
      .get();
    for (const draft of expired.docs) {
      const d = draft.data();
      if (d.phase === "draft")
        await bucket().deleteFiles({
          prefix: `orders/${d.uid}/${draft.id}/`,
          force: true,
        });
      const batch = db.batch();
      for (const f of d.files)
        if (d.phase === "draft") batch.delete(db.doc(`uploads/${f.id}`));
      batch.delete(draft.ref);
      await batch.commit();
    }
    const rates = await db
      .collection("rateLimits")
      .where("expiresAt", "<", new Date())
      .limit(400)
      .get();
    const batch = db.batch();
    rates.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  },
);
