const { HttpsError } = require("firebase-functions/v2/https");
const MAX_SIZE = 12 * 1024 * 1024,
  MAX_FILES = 5;
const EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "jpg",
  "jpeg",
  "png",
];
const STATUSES = [
  "Pending",
  "Reviewed",
  "Accepted",
  "In Progress",
  "Awaiting Customer",
  "Completed",
  "Cancelled",
];
const PAYMENTS = [
  "Unpaid",
  "Awaiting Payment",
  "Paid",
  "Refunded",
  "Not Required",
];
function fail(message) {
  throw new HttpsError("invalid-argument", message);
}
function text(v, label, min = 1, max = 1000) {
  if (
    typeof v !== "string" ||
    v.trim().length < min ||
    v.length > max ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v)
  )
    fail(`${label} is invalid.`);
  return v.trim();
}
function optional(v, label, max) {
  return v == null || v === "" ? "" : text(v, label, 0, max);
}
function bool(v, label) {
  if (typeof v !== "boolean") fail(`${label} must be true or false.`);
  return v;
}
function amount(v, label, nullable = false) {
  if (nullable && v === null) return null;
  if (
    typeof v !== "number" ||
    !Number.isSafeInteger(v) ||
    v < 0 ||
    v > 10000000
  )
    fail(`${label} must be a whole KSh amount between 0 and 10,000,000.`);
  return v;
}
function email(v) {
  const value = optional(v, "Email", 254);
  if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    fail("Email is invalid.");
  return value;
}
function date(v, label, optionalDate = false) {
  if (optionalDate && !v) return "";
  if (
    typeof v !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(v) ||
    !Number.isFinite(Date.parse(v)) ||
    new Date(v).toISOString().slice(0, 10) !== v
  )
    fail(`${label} is invalid.`);
  return v;
}
function orderInput(d) {
  if (!d || typeof d !== "object") fail("Missing order details.");
  const deliveryDate = date(d.deliveryDate, "Delivery date");
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Africa/Nairobi",
  });
  if (deliveryDate < today)
    fail("Delivery date must be today or later (Kenya time).");
  if (d.consent !== true)
    fail("Please agree to the service and privacy terms.");
  const phone = text(d.phone, "Phone", 7, 20);
  if (!/^\+?[0-9][0-9 ()-]{6,19}$/.test(phone))
    fail("Phone number is invalid.");
  if (!["quote", "fixed"].includes(d.pricingMode))
    fail("Invalid pricing preference.");
  return {
    serviceId: text(d.serviceId, "Service ID", 1, 80),
    fullName: text(d.fullName, "Full name", 2, 120),
    phone,
    email: email(d.email),
    requirements: text(d.requirements, "Requirements", 10, 5000),
    deliveryDate,
    pricingMode: d.pricingMode,
    consent: true,
  };
}
function normalize(v) {
  return String(v || "")
    .normalize("NFKC")
    .toLowerCase()
    .trim();
}
function searchTokens(...values) {
  const tokens = new Set();
  for (const raw of values) {
    const v = normalize(raw);
    for (const word of [v, ...v.split(/\s+/)])
      for (let i = 1; i <= Math.min(word.length, 60); i++)
        tokens.add(word.slice(0, i));
  }
  return [...tokens];
}
function filename(v) {
  const name = text(v, "Filename", 1, 180);
  if (/[\\/]/.test(name) || name.includes("..")) fail("Invalid filename.");
  const ext = name.split(".").pop().toLowerCase();
  if (!EXTENSIONS.includes(ext)) fail("Unsupported file extension.");
  return { name, ext };
}
function validateBytes(buffer, ext) {
  const b = Buffer.from(buffer);
  if (!b.length || b.length > MAX_SIZE) fail("Invalid file size.");
  const hex = b.subarray(0, 8).toString("hex");
  if (ext === "pdf") {
    if (
      b.subarray(0, 5).toString() !== "%PDF-" ||
      !b
        .subarray(Math.max(0, b.length - 2048))
        .toString()
        .includes("%%EOF")
    )
      fail("Not a valid PDF document.");
  } else if (["jpg", "jpeg"].includes(ext)) {
    if (
      hex.slice(0, 6) !== "ffd8ff" ||
      b.subarray(-2).toString("hex") !== "ffd9"
    )
      fail("Not a valid JPEG image.");
  } else if (ext === "png") {
    if (
      hex !== "89504e470d0a1a0a" ||
      !b.subarray(-12).includes(Buffer.from("IEND"))
    )
      fail("Not a valid PNG image.");
  } else if (["doc", "xls", "ppt"].includes(ext)) {
    if (hex !== "d0cf11e0a1b11e1") fail("Not a valid legacy Office document.");
    const markers = {
      doc: "WordDocument",
      xls: "Workbook",
      ppt: "PowerPoint Document",
    };
    if (
      !b.includes(Buffer.from(markers[ext], "utf16le")) &&
      !(ext === "xls" && b.includes(Buffer.from("Book", "utf16le")))
    )
      fail("Office file contents do not match the selected format.");
  } else {
    if (!["504b0304", "504b0506"].includes(hex.slice(0, 8)))
      fail("Not a valid Office archive.");
    const AdmZip = require("adm-zip");
    let entries;
    try {
      entries = new AdmZip(b).getEntries();
    } catch {
      fail("Invalid Office archive.");
    }
    if (
      entries.length > 2000 ||
      entries.reduce((n, e) => n + e.header.size, 0) > 64 * 1024 * 1024
    )
      fail("Office archive expands beyond safe limits.");
    if (
      entries.some(
        (e) =>
          e.entryName.includes("..") ||
          e.entryName.startsWith("/") ||
          /vbaProject|\.exe$|\.dll$|\.js$|\.vbs$|\.bat$|\.cmd$|\.ps1$/i.test(
            e.entryName,
          ),
      )
    )
      fail("Executable or macro content is not allowed.");
    const prefix = { docx: "word/", xlsx: "xl/", pptx: "ppt/" }[ext];
    if (
      !entries.some((e) => e.entryName === "[Content_Types].xml") ||
      !entries.some((e) => e.entryName.startsWith(prefix))
    )
      fail("Office archive contents do not match the selected format.");
  }
  return true;
}
module.exports = {
  MAX_SIZE,
  MAX_FILES,
  EXTENSIONS,
  STATUSES,
  PAYMENTS,
  text,
  optional,
  bool,
  amount,
  email,
  date,
  orderInput,
  normalize,
  searchTokens,
  filename,
  validateBytes,
  fail,
};
