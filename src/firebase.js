import { initializeApp } from "firebase/app";
import {
  getAuth,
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
const env = import.meta.env;
const emulators = env.VITE_USE_EMULATORS === "true";
export const configured = Boolean(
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
  async roles() {
    if (!auth?.currentUser) return {};
    return (await auth.currentUser.getIdTokenResult(true)).claims;
  },
  async ensureUser() {
    ready();
    if (!auth.currentUser) await signInAnonymously(auth);
    return auth.currentUser;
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
    return (await httpsCallable(fns, name)(data)).data;
  },
  async publicData() {
    ready();
    const [services, settings, content] = await Promise.all([
      getDocs(collection(db, "services")),
      getDoc(doc(db, "public", "settings")),
      getDoc(doc(db, "public", "content")),
    ]);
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
    "functions/not-found":
      "No matching order was found, or the verification code is incorrect.",
  };
  return (
    messages[code] || error.message || "Something went wrong. Please try again."
  );
}
