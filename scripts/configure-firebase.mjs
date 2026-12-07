import { readFile, writeFile, rename } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

export function validateWebConfiguration(input, siteKey) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Supply a Firebase web configuration JSON object.");
  if (
    "private_key" in input ||
    "private_key_id" in input ||
    "client_email" in input ||
    input.type === "service_account"
  )
    throw new Error(
      "Do not use service-account credentials. This helper accepts public web configuration only.",
    );
  const config = {};
  for (const key of [
    "apiKey",
    "authDomain",
    "projectId",
    "storageBucket",
    "appId",
  ]) {
    if (
      typeof input[key] !== "string" ||
      !input[key].trim() ||
      /[\r\n]/.test(input[key]) ||
      input[key].includes("...") ||
      input[key].includes("…")
    )
      throw new Error(
        `Missing, cropped or invalid ${key}. Copy the complete value from Firebase.`,
      );
    config[key] = input[key].trim();
  }
  if (!/^AIza[A-Za-z0-9_-]{35}$/.test(config.apiKey))
    throw new Error(
      "The Firebase public web API key is incomplete or malformed.",
    );
  if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(config.projectId))
    throw new Error("The project ID is invalid.");
  if (!/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(config.authDomain))
    throw new Error(
      "Use the Auth domain hostname, without https:// or a path.",
    );
  if (!/^[a-z0-9][a-z0-9._-]{1,220}$/.test(config.storageBucket))
    throw new Error(
      "Use the exact Storage bucket name, without gs:// or a path.",
    );
  if (!/^1:\d+:web:[a-z0-9]+$/i.test(config.appId))
    throw new Error("The Firebase web app ID is incomplete or malformed.");
  if (typeof siteKey !== "string" || !/^[A-Za-z0-9_-]{20,200}$/.test(siteKey))
    throw new Error(
      "Supply the public reCAPTCHA Enterprise App Check site key. Never supply its secret key.",
    );
  return config;
}
export async function configureFirebase(input, siteKey, projectRoot) {
  const c = validateWebConfiguration(input, siteKey);
  const lines = [
    "# Public Firebase web configuration; no privileged credentials.",
    `VITE_FIREBASE_API_KEY=${c.apiKey}`,
    `VITE_FIREBASE_AUTH_DOMAIN=${c.authDomain}`,
    `VITE_FIREBASE_PROJECT_ID=${c.projectId}`,
    `VITE_FIREBASE_STORAGE_BUCKET=${c.storageBucket}`,
    `VITE_FIREBASE_APP_ID=${c.appId}`,
    "VITE_FIREBASE_REGION=europe-west1",
    `VITE_RECAPTCHA_SITE_KEY=${siteKey}`,
    "VITE_USE_EMULATORS=false",
    "",
  ];
  const envFile = resolve(projectRoot, ".env.local");
  await writeFile(envFile + ".tmp", lines.join("\n"), { mode: 0o600 });
  await rename(envFile + ".tmp", envFile);
  await writeFile(
    resolve(projectRoot, ".firebaserc"),
    JSON.stringify({ projects: { default: c.projectId } }, null, 2) + "\n",
  );
  return { projectId: c.projectId };
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const [filename, siteKey] = process.argv.slice(2);
    if (!filename || !siteKey)
      throw new Error(
        "Usage: npm run configure:firebase -- firebase.web.json PUBLIC_RECAPTCHA_SITE_KEY",
      );
    const input = JSON.parse(await readFile(resolve(filename), "utf8"));
    const root = fileURLToPath(new URL("../", import.meta.url));
    const result = await configureFirebase(input, siteKey, root);
    console.log(
      `Local web configuration prepared for ${result.projectId}. No cloud resources were changed and no live connection was verified.`,
    );
    console.log(
      "Complete FIREBASE-SETUP.md, approve policies, deploy the backend, then rebuild and verify the frontend.",
    );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
