"use client";
import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  clientAuth,
  completeRedirectSignIn,
  googleSignIn,
  logOut,
} from "@/lib/auth/client";
import { authErrorMessage } from "@/lib/auth/errors";
import { Button } from "./ui/button";
import styles from "./screens.module.css";
export function useProfileAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    try {
      void completeRedirectSignIn().catch((redirectError) => {
        if (active) setError(authErrorMessage(redirectError));
      });
      return onAuthStateChanged(
        clientAuth(),
        (value) => {
          if (!active) return;
          setUser(value);
          setLoading(false);
        },
        () => {
          if (!active) return;
          setLoading(false);
          setError("Sign-in could not be restored. Please retry.");
        },
      );
    } catch (error) {
      queueMicrotask(() => {
        if (!active) return;
        setLoading(false);
        setError(
          error instanceof Error ? error.message : "Sign-in unavailable.",
        );
      });
    }
    return () => {
      active = false;
    };
  }, []);
  return { user, loading, error };
}
export function AuthControl() {
  const { user, loading, error } = useProfileAuth();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function act() {
    setBusy(true);
    setMessage("");
    try {
      if (user) await logOut();
      else await googleSignIn();
    } catch (error) {
      setMessage(authErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={styles.authControl}>
      <Button
        type="button"
        variant="secondary"
        disabled={loading || busy}
        onClick={() => void act()}
      >
        {loading
          ? "Restoring sign-in…"
          : busy
            ? "Please wait…"
            : user
              ? "Sign out"
              : "Continue with Google"}
      </Button>
      {user && (
        <p className={styles.authIdentity}>{user.displayName || user.email}</p>
      )}
      {(message || error) && (
        <p role="status" className={styles.authStatus}>
          {message || error}
        </p>
      )}
    </div>
  );
}
