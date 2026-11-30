"use client";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
let initialized = false;
export function clientAuth() {
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
  if (!config.apiKey || !config.projectId)
    throw new Error(
      "Sign-in is temporarily unavailable. You can still analyze your CV.",
    );
  const auth = getAuth(getApps().length ? getApp() : initializeApp(config));
  if (!initialized && process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL)
    connectAuthEmulator(
      auth,
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL,
      { disableWarnings: true },
    );
  initialized = true;
  return auth;
}
export async function googleSignIn() {
  return signInWithPopup(clientAuth(), new GoogleAuthProvider());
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
  const data: unknown = await response.json();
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
