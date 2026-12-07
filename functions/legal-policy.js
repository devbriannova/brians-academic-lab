const { HttpsError } = require("firebase-functions/v2/https");
const legal = require("./legal-version.json");
function assertPolicyLaunchReady(
  metadata = legal,
  emulator = process.env.FUNCTIONS_EMULATOR === "true",
) {
  if (emulator) return; // Local synthetic testing only; never enabled by request data.
  const date = metadata.effectiveDate;
  if (
    metadata.approved !== true ||
    typeof metadata.version !== "string" ||
    metadata.version.includes("draft") ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date || "") ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date ||
    date > new Date().toISOString().slice(0, 10)
  ) {
    throw new HttpsError(
      "failed-precondition",
      "The business policies have not been approved for launch. No order has been submitted.",
    );
  }
}
module.exports = { assertPolicyLaunchReady, legal };
