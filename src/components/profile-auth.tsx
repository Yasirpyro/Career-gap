"use client";
import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { clientAuth, googleSignIn, logOut } from "@/lib/auth/client";
import { authErrorMessage } from "@/lib/auth/errors";
import { Button } from "./ui/button";
export function useProfileAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      return onAuthStateChanged(
        clientAuth(),
        (value) => {
          setUser(value);
          setLoading(false);
        },
        () => {
          setLoading(false);
          setError("Sign-in could not be restored. Please retry.");
        },
      );
    } catch (error) {
      queueMicrotask(() => {
        setLoading(false);
        setError(
          error instanceof Error ? error.message : "Sign-in unavailable.",
        );
      });
    }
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
    <div>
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
      {user && <p className="muted-copy">{user.displayName || user.email}</p>}
      {(message || error) && <p role="status">{message || error}</p>}
    </div>
  );
}
