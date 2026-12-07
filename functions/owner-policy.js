const OWNER_EMAIL = "devbriannova@gmail.com";
function ownerIdentity(token) {
  return token?.email_verified === true && typeof token.email === "string" && token.email.toLowerCase() === OWNER_EMAIL;
}
function profileUrl(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (text.length > 2000) throw new Error("Profile photo URL is too long.");
  const url = new URL(text);
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("Use an HTTPS profile-photo URL without credentials.");
  return url.href;
}
function cardRating(value) {
  if (value === "" || value == null) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 5 || Math.abs(value * 10 - Math.round(value * 10)) > 0.00001) throw new Error("Rating must be 0–5 in steps of 0.1.");
  return value;
}
module.exports = { OWNER_EMAIL, ownerIdentity, profileUrl, cardRating };
