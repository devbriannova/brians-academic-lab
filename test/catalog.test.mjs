import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  INITIAL_SERVICES,
  validateOrder,
  validateFile,
  whatsappLink,
  money,
  STATUSES,
} from "../src/catalog.js";
const require = createRequire(import.meta.url),
  V = require("../functions/validation.js");
const input = {
  serviceId: "cv-creation",
  fullName: "Sample Customer",
  phone: "+254700000000",
  email: "",
  requirements: "Format my original CV using the supplied content.",
  deliveryDate: "2099-01-01",
  consent: true,
  pricingMode: "quote",
};
test("exactly the required ten services, unique IDs and editable placeholders", () => {
  assert.equal(INITIAL_SERVICES.length, 10);
  assert.equal(new Set(INITIAL_SERVICES.map((s) => s.id)).size, 10);
  for (const s of INITIAL_SERVICES) {
    assert.ok(s.placeholder);
    assert.ok(s.customQuote);
    assert.ok(s.startingPrice >= 0);
  }
});
test("currency and quotation presentation", () => {
  assert.equal(money(8000), "KSh 8,000");
  assert.equal(money(null), "Custom quote");
});
test("all seven requested order states", () =>
  assert.deepEqual(STATUSES, [
    "Pending",
    "Reviewed",
    "Accepted",
    "In Progress",
    "Awaiting Customer",
    "Completed",
    "Cancelled",
  ]));
test("valid frontend order, optional email", () =>
  assert.deepEqual(validateOrder(input), {}));
test("required fields and consent are validated", () =>
  assert.equal(Object.keys(validateOrder({})).length, 6));
test("invalid email and past date rejected", () => {
  const errors = validateOrder({
    ...input,
    email: "bad",
    deliveryDate: "2020-01-01",
  });
  assert.ok(errors.email);
  assert.ok(errors.deliveryDate);
});
test("executable, zero byte and oversized files rejected", () => {
  assert.ok(validateFile({ name: "bad.exe", size: 50 }));
  assert.ok(validateFile({ name: "a.pdf", size: 0 }));
  assert.ok(validateFile({ name: "a.pdf", size: 13 * 1024 * 1024 }));
});
test("all ten accepted file extensions pass client screening", () => {
  for (const ext of V.EXTENSIONS)
    assert.equal(validateFile({ name: `a.${ext}`, size: 500 }), "");
});
test("WhatsApp remains unconfigured without a number", () => {
  assert.equal(whatsappLink(""), "");
  assert.match(
    whatsappLink("+254700000000", "Order DBL-X"),
    /^https:\/\/wa.me\/254700000000\?text=Order%20DBL-X$/,
  );
});
test("server rejects missing consent, stale date, invalid date and invalid phone", () => {
  for (const changes of [
    { consent: false },
    { deliveryDate: "2020-01-01" },
    { deliveryDate: "2099-02-31" },
    { phone: "not-a-phone" },
  ])
    assert.throws(() => V.orderInput({ ...input, ...changes }));
  assert.equal(V.orderInput(input).email, "");
});
test("server rejects arbitrary pricing modes and noninteger amounts", () => {
  assert.throws(() => V.orderInput({ ...input, pricingMode: "free" }));
  assert.throws(() => V.amount(-10, "Price"));
  assert.throws(() => V.amount(1.1, "Price"));
  assert.throws(() => V.amount("200", "Price"));
});
test("filename path traversal and unsupported extensions rejected", () => {
  for (const name of ["../test.pdf", "a/b.pdf", "bad.exe", "bad.pdf.exe"])
    assert.throws(() => V.filename(name));
});
test("signature verification rejects disguised executable uploads for every format", () => {
  for (const ext of V.EXTENSIONS)
    assert.throws(() =>
      V.validateBytes(Buffer.from("MZThis is not a document"), ext),
    );
});
test("PDF validation requires header and EOF", () => {
  assert.equal(
    V.validateBytes(Buffer.from("%PDF-1.4\ncontent\n%%EOF"), "pdf"),
    true,
  );
  assert.throws(() => V.validateBytes(Buffer.from("%PDF-1.4 garbage"), "pdf"));
});
test("Office archives must match the claimed type and reject executable entries", () => {
  const AdmZip = require("../functions/node_modules/adm-zip");
  const zip = new AdmZip();
  zip.addFile("[Content_Types].xml", Buffer.from("<Types/>"));
  zip.addFile("word/document.xml", Buffer.from("<document/>"));
  assert.ok(V.validateBytes(zip.toBuffer(), "docx"));
  assert.throws(() => V.validateBytes(zip.toBuffer(), "xlsx"));
  zip.addFile("word/vbaProject.bin", Buffer.from("macro"));
  assert.throws(() => V.validateBytes(zip.toBuffer(), "docx"));
});
test("search tokens support normalized prefix matching", () => {
  const tokens = V.searchTokens("Sample Customer", "DBL-20260101-ABC");
  assert.ok(tokens.includes("sam"));
  assert.ok(tokens.includes("customer"));
  assert.ok(tokens.includes("dbl-"));
});
