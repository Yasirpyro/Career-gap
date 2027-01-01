"use client";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import {
  connectStorageEmulator,
  getStorage,
  ref,
  uploadBytes,
  getBlob,
  deleteObject,
} from "firebase/storage";
let initialized = false;
let storageEmulatorInitialized = false;
function firebaseApp() {
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  };
  if (!config.apiKey || !config.projectId)
    throw new Error(
      "Sign-in is temporarily unavailable. You can still analyze your CV.",
    );
  return getApps().length ? getApp() : initializeApp(config);
}
export function clientAuth() {
  const auth = getAuth(firebaseApp());
  if (!initialized && process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL)
    connectAuthEmulator(
      auth,
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL,
      { disableWarnings: true },
    );
  initialized = true;
  return auth;
}
export function clientStorage() {
  if (!process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET)
    throw new Error(
      "Cloud PDF sync is unavailable until Firebase Storage is configured.",
    );
  const storage = getStorage(firebaseApp());
  const emulator = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_EMULATOR_URL;
  if (!storageEmulatorInitialized && emulator) {
    const address = new URL(emulator);
    connectStorageEmulator(storage, address.hostname, Number(address.port));
    storageEmulatorInitialized = true;
  }
  return storage;
}
export const cloudFile = {
  ref,
  uploadBytes,
  getBlob,
  deleteObject,
};
function shouldFallbackToRedirect(error: unknown) {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : "";
  return (
    code === "auth/popup-blocked" ||
    code === "auth/operation-not-supported-in-this-environment"
  );
}
export async function googleSignIn() {
  const auth = clientAuth();
  const provider = new GoogleAuthProvider();
  try {
    return await signInWithPopup(auth, provider);
  } catch (error) {
    if (shouldFallbackToRedirect(error)) {
      await signInWithRedirect(auth, provider);
      return null;
    }
    throw error;
  }
}
export async function completeRedirectSignIn() {
  return getRedirectResult(clientAuth());
}
export async function logOut() {
  return signOut(clientAuth());
}
export async function profileRequest(
  user: User,
  path = "",
  method = "GET",
  body?: unknown,
): Promise<unknown> {
  const token = await user.getIdToken();
  const response = await fetch(`/api/profile${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(
        response.ok
          ? "Your profile service returned an unexpected response. Please retry."
          : "Your profile service is temporarily unavailable. Please retry.",
      );
    }
  }
  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data &&
      "message" in data &&
      typeof data.message === "string"
        ? data.message
        : "Your profile could not be updated. Please retry.";
    throw new Error(message);
  }
  return data;
}
