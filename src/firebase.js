import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  linkWithPopup,
  signInWithRedirect,
  linkWithRedirect,
  getRedirectResult,
  connectAuthEmulator,
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  collection,
  getDocs,
  getDocsFromServer,
  getDocFromServer,
  doc,
  getDoc,
} from "firebase/firestore";
import {
  getStorage,
  connectStorageEmulator,
  ref,
  uploadBytesResumable,
} from "firebase/storage";
import {
  getFunctions,
  connectFunctionsEmulator,
  httpsCallable,
} from "firebase/functions";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from "firebase/app-check";
import publicFirebase from "../firebase.web.json";
import publicApp from "./public-app-config.json";
const buildEnv = import.meta.env;
const env = { ...buildEnv };
const fields = {
  apiKey: "API_KEY",
  authDomain: "AUTH_DOMAIN",
  projectId: "PROJECT_ID",
  storageBucket: "STORAGE_BUCKET",
  appId: "APP_ID",
};
// Public browser settings are deliberately tracked; they are not Admin credentials.
const hasFirebaseOverride = Object.values(fields).some((key) =>
  Boolean(buildEnv["VITE_FIREBASE_" + key]),
);
if (!hasFirebaseOverride)
  for (const [key, suffix] of Object.entries(fields))
    env["VITE_FIREBASE_" + suffix] = publicFirebase[key];
env.VITE_RECAPTCHA_SITE_KEY ||= publicApp.recaptchaSiteKey;

const emulators = env.VITE_USE_EMULATORS === "true";
export const configured =
  buildEnv.VITE_DISABLE_FIREBASE !== "true" &&
  Boolean(
    env.VITE_FIREBASE_API_KEY &&
    env.VITE_FIREBASE_PROJECT_ID &&
    env.VITE_FIREBASE_AUTH_DOMAIN &&
    env.VITE_FIREBASE_STORAGE_BUCKET &&
    env.VITE_FIREBASE_APP_ID &&
    (emulators || env.VITE_RECAPTCHA_SITE_KEY),
  );
let auth, db, storage, fns;
if (configured) {
  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    appId: env.VITE_FIREBASE_APP_ID,
  });
  if (!emulators)
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(env.VITE_RECAPTCHA_SITE_KEY),
      isTokenAutoRefreshEnabled: true,
    });
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
  fns = getFunctions(app, env.VITE_FIREBASE_REGION || "europe-west1");
  if (emulators) {
    if (!["localhost", "127.0.0.1"].includes(location.hostname))
      throw new Error("Emulator mode is restricted to local development.");
    connectAuthEmulator(auth, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
    connectStorageEmulator(storage, "127.0.0.1", 9199);
    connectFunctionsEmulator(fns, "127.0.0.1", 5001);
  }
}
function ready() {
  if (!configured)
    throw new Error(
      "Firebase setup is required. No request has been submitted.",
    );
}
export const api = {
  configured,
  watchAuth(callback) {
    if (!configured) {
      callback(null);
      return () => {};
    }
    return onAuthStateChanged(auth, callback);
  },
  async updateDisplayName(name) {
    ready();
    if (!auth.currentUser || auth.currentUser.isAnonymous) throw new Error("Sign in to update your profile name.");
    const clean = String(name || "").trim();
    if (clean.length < 2 || clean.length > 120) throw new Error("Use a name between 2 and 120 characters.");
    await updateProfile(auth.currentUser, { displayName: clean });
    return clean;
  },
  async roles() {
    if (!auth?.currentUser) return {};
    return (await auth.currentUser.getIdTokenResult(true)).claims;
  },
  async ensureUser() {
    ready();
    if (!auth.currentUser) await signInAnonymously(auth);
    return auth.currentUser;
  },
  async google(redirect = false) {
    ready();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    if (redirect)
      return auth.currentUser?.isAnonymous
        ? linkWithRedirect(auth.currentUser, provider)
        : signInWithRedirect(auth, provider);
    return auth.currentUser?.isAnonymous
      ? linkWithPopup(auth.currentUser, provider)
      : signInWithPopup(auth, provider);
  },
  async completeGoogleRedirect() {
    if (configured) return getRedirectResult(auth);
  },
  async provisionOwner() {
    ready();
    const result = (await httpsCallable(fns, "provisionOwner", { timeout: 20000 })({})).data;
    await auth.currentUser.getIdToken(true);
    return result;
  },
  async login(email, password) {
    ready();
    return signInWithEmailAndPassword(auth, email, password);
  },
  async signup(email, password, name) {
    ready();
    let result;
    if (auth.currentUser?.isAnonymous)
      result = await linkWithCredential(
        auth.currentUser,
        EmailAuthProvider.credential(email, password),
      );
    else result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, { displayName: name });
    await sendEmailVerification(result.user);
    return result;
  },
  async reset(email) {
    ready();
    return sendPasswordResetEmail(auth, email);
  },
  async logout() {
    ready();
    return signOut(auth);
  },
  async call(name, data = {}) {
    ready();
    return (await httpsCallable(fns, name, { timeout: 20000 })(data)).data;
  },
  async publicData() {
    ready();
    let timer;
    const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(Object.assign(new Error("Catalogue connection timed out."), { code: "catalogue/timeout" })), 15000); });
    let records;
    try { records = await Promise.race([timeout, Promise.all([
      getDocsFromServer(collection(db, "services")),
      getDocFromServer(doc(db, "public", "settings")),
      getDocFromServer(doc(db, "public", "content")),
    ])]); } finally { clearTimeout(timer); }
    const [services, settings, content] = records;
    return {
      services: services.docs.map((d) => ({ ...d.data(), id: d.id })),
      settings: settings.data(),
      content: content.data(),
    };
  },
  async upload(orderId, fileId, file, onProgress) {
    ready();
    return new Promise((resolve, reject) => {
      const task = uploadBytesResumable(
        ref(storage, `orders/${auth.currentUser.uid}/${orderId}/${fileId}`),
        file,
        { contentType: file.type || "application/octet-stream" },
      );
      task.on(
        "state_changed",
        (snapshot) =>
          onProgress(
            Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100),
          ),
        reject,
        () => resolve(),
      );
    });
  },
};
export function friendlyError(error) {
  const code = error?.code || "";
  const messages = {
    "auth/unauthorized-domain":
      "This website domain is not authorized in Firebase Auth. Add the exact Netlify hostname in Firebase Console → Authentication → Settings → Authorized domains.",
    "auth/operation-not-allowed":
      "This sign-in provider is disabled. Enable Google or Email/Password in Firebase Console → Authentication → Sign-in method.",
    "auth/popup-blocked":
      "The browser blocked the Google window. Allow popups or select Try Google in this tab.",
    "auth/popup-closed-by-user":
      "The Google window was closed. You can try again.",
    "auth/cancelled-popup-request":
      "A Google sign-in window is already opening. Finish it before trying again.",
    "auth/credential-already-in-use":
      "This Google account already exists. Sign out of the guest session and sign in with Google. Guest orders are not automatically merged into an existing account.",
    "auth/account-exists-with-different-credential":
      "This email uses another sign-in method. Sign in with that method first; accounts are not silently merged.",
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/email-already-in-use":
      "This email already has an account. Sign in instead.",
    "auth/weak-password": "Use at least 12 characters for your password.",
    "auth/too-many-requests": "Too many attempts. Please wait and try again.",
    "auth/network-request-failed": "Connection interrupted. Please try again.",
    "functions/unauthenticated": "Please sign in and try again.",
    "functions/permission-denied":
      "You do not have permission to perform this action.",
    "functions/unavailable": "The server is unavailable. Please retry later.",
    "functions/deadline-exceeded": "The backend did not respond in time. Your dashboard and local photo crop are still available. Retry after checking deployment.",
    "functions/resource-exhausted": "Too many requests. Wait a minute and retry.",
    "functions/not-found":
      "No matching order was found, or the verification code is incorrect.",
    "functions/internal":
      "The backend returned an internal error. The owner should confirm the latest functions and Firestore indexes are deployed, then try again.",
    "functions/failed-precondition":
      "A required backend setup step is incomplete. The owner should check the deployment and database configuration.",
  };
  return (
    (code === "functions/failed-precondition" && error?.message ? error.message : messages[code]) || error?.message || "Something went wrong. Please try again."
  );
}
