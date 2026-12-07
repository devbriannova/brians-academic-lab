import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, mkdir, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import {
  validateWebConfiguration,
  configureFirebase,
} from "../scripts/configure-firebase.mjs";
const require = createRequire(import.meta.url);
const {
  assertPolicyLaunchReady,
  legal,
} = require("../functions/legal-policy.js");
const policies = JSON.parse(
  await readFile(new URL("../src/policies.json", import.meta.url), "utf8"),
);
const valid = {
  apiKey: "AIza" + "A".repeat(35),
  authDomain: "sample-project.firebaseapp.com",
  projectId: "sample-project",
  storageBucket: "sample-project.firebasestorage.app",
  appId: "1:123456789:web:abcdef123456",
};
const siteKey = "public-site-key-for-synthetic-unit-tests";
test("four complete policies and fuller About copy have correct public routes", () => {
  assert.deepEqual(Object.keys(policies.documents), [
    "privacy",
    "terms",
    "refunds",
    "acceptable-use",
  ]);
  for (const [id, doc] of Object.entries(policies.documents)) {
    assert.equal(doc.path, "/" + id);
    assert.ok(doc.sections.length >= 5);
    assert.ok(
      doc.sections.every(
        (s) =>
          s.title &&
          s.paragraphs.length &&
          s.paragraphs.every((p) => typeof p === "string" && p.length > 30),
      ),
    );
  }
  assert.ok(policies.aboutSections.length >= 5);
});
test("frontend and backend policy version/approval/effective date are synchronized", () => {
  assert.equal(policies.meta.version, legal.version);
  assert.equal(policies.meta.approved, legal.approved);
  assert.equal(
    policies.meta.approved ? policies.meta.effectiveDate : "",
    legal.effectiveDate,
  );
});
test("production refuses unapproved policies", () => {
  assert.throws(
    () =>
      assertPolicyLaunchReady(
        { version: "2026-12-v1", approved: false, effectiveDate: "2026-12-01" },
        false,
      ),
    /not been approved/,
  );
});
test("production refuses draft versions, impossible dates and future dates", () => {
  for (const data of [
    { version: "2026-12-draft", approved: true, effectiveDate: "2026-12-01" },
    { version: "v1", approved: true, effectiveDate: "2026-02-30" },
    { version: "v1", approved: true, effectiveDate: "2999-01-01" },
  ])
    assert.throws(() => assertPolicyLaunchReady(data, false));
});
test("approved effective policy can pass the production guard", () => {
  assert.doesNotThrow(() =>
    assertPolicyLaunchReady(
      { version: "approved-v1", approved: true, effectiveDate: "2020-01-01" },
      false,
    ),
  );
});
test("explicit local emulator mode permits synthetic draft-policy testing", () => {
  assert.doesNotThrow(() => assertPolicyLaunchReady({ approved: false }, true));
});
test("configuration helper accepts complete synthetic public web settings only", () => {
  assert.deepEqual(validateWebConfiguration(valid, siteKey), valid);
});
test("configuration helper refuses cropped or missing settings and missing App Check key", () => {
  for (const c of [
    { ...valid, apiKey: "AIza..." },
    { ...valid, appId: "1:123" },
    { ...valid, storageBucket: "" },
  ])
    assert.throws(() => validateWebConfiguration(c, siteKey));
  assert.throws(() => validateWebConfiguration(valid, ""));
});
test("configuration helper refuses service-account credentials", () => {
  assert.throws(
    () =>
      validateWebConfiguration(
        { ...valid, private_key: "DO NOT USE" },
        siteKey,
      ),
    /service-account/,
  );
});
test("configuration helper writes production-mode files locally without deploying", async () => {
  const base = fileURLToPath(new URL("../test-results/", import.meta.url));
  await mkdir(base, { recursive: true });
  const dir = await mkdtemp(join(base, "config-test-"));
  try {
    await configureFirebase(valid, siteKey, dir);
    const env = await readFile(join(dir, ".env.local"), "utf8");
    assert.ok(env.includes("VITE_USE_EMULATORS=false"));
    assert.ok(env.includes("VITE_RECAPTCHA_SITE_KEY=" + siteKey));
    const rc = JSON.parse(await readFile(join(dir, ".firebaserc"), "utf8"));
    assert.equal(rc.projects.default, valid.projectId);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("frontend uses Enterprise App Check without duplicate script or Analytics initialization", async () => {
  const frontend = await readFile(
    new URL("../src/firebase.js", import.meta.url),
    "utf8",
  );
  const html = await readFile(
    new URL("../index.html", import.meta.url),
    "utf8",
  );
  assert.ok(
    frontend.includes(
      "new ReCaptchaEnterpriseProvider(env.VITE_RECAPTCHA_SITE_KEY)",
    ),
  );
  assert.ok(!frontend.includes("ReCaptchaV3Provider"));
  assert.ok(!frontend.includes("getAnalytics"));
  assert.ok(!html.includes("enterprise.js"));
});

test("Cloudflare static-asset deployment uses native SPA handling without a redirect loop", async () => {
  const { access } = await import("node:fs/promises");
  const config = JSON.parse(
    await readFile(new URL("../wrangler.jsonc", import.meta.url), "utf8"),
  );
  assert.equal(config.name, "brians-academic-lab");
  assert.equal(config.assets.directory, "./dist");
  assert.equal(config.assets.not_found_handling, "single-page-application");
  await assert.rejects(
    access(new URL("../public/_redirects", import.meta.url)),
  );
  const vite = await readFile(
    new URL("../vite.config.js", import.meta.url),
    "utf8",
  );
  assert.ok(!vite.includes("@cloudflare/vite-plugin"));
});

test("production builds have tracked public Firebase settings with emulator mode disabled", async () => {
  const production = await readFile(
    new URL("../.env.production", import.meta.url),
    "utf8",
  );
  const env = Object.fromEntries(
    production
      .split("\n")
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => line.split("=")),
  );
  const config = JSON.parse(
    await readFile(new URL("../firebase.web.json", import.meta.url), "utf8"),
  );
  assert.equal(env.VITE_FIREBASE_PROJECT_ID, config.projectId);
  assert.equal(env.VITE_FIREBASE_API_KEY, config.apiKey);
  assert.equal(env.VITE_USE_EMULATORS, "false");
  assert.ok(env.VITE_RECAPTCHA_SITE_KEY);
  assert.ok(!production.includes("private_key"));
});
