"use client";
import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  clientAuth,
  completeRedirectSignIn,
  googleSignIn,
  logOut,
  GOOGLE_SIGN_IN_COMPLETED_EVENT,
} from "@/lib/auth/client";
import { authErrorMessage } from "@/lib/auth/errors";
import {
  cloudSyncChoice,
  cloudSyncEnabled,
  dismissCloudSync,
  enableCloudSync,
  CLOUD_SYNC_RETRY_EVENT,
  CLOUD_SYNC_STATUS_EVENT,
  type CloudSyncStatus,
  CLOUD_SYNC_ENABLED_EVENT,
} from "@/lib/profile/cloud-sync";
import {
  getCloudSyncChoice,
  setCloudSyncChoice,
} from "@/lib/profile/sync-choice";
import { Button } from "./ui/button";
import styles from "./screens.module.css";
type SyncRetryAction = "choice" | "enable" | "dismiss" | "sync";
const SYNC_DIALOG_CLOSE_MS = 180;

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
  const [syncEnabledUid, setSyncEnabledUid] = useState<string | null>(null);
  const [syncedUid, setSyncedUid] = useState<string | null>(null);
  const [syncStateLoadedUid, setSyncStateLoadedUid] = useState<string | null>(
    null,
  );
  const [syncPromptUid, setSyncPromptUid] = useState<string | null>(null);
  const [syncPhase, setSyncPhase] = useState<
    "consent" | "enabling" | "syncing" | "error"
  >("consent");
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncErrorState, setSyncErrorState] = useState<{
    uid: string;
    message: string;
    retry: SyncRetryAction;
  } | null>(null);
  const currentUid = useRef<string | null>(null);
  const dialogUid = useRef<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeTimer = useRef<number | null>(null);
  const syncEnabled = user?.uid === syncEnabledUid;
  const showSyncPrompt = user?.uid === syncPromptUid;
  const syncError =
    syncErrorState && user?.uid === syncErrorState.uid
      ? syncErrorState.message
      : "";

  useEffect(() => {
    currentUid.current = user?.uid ?? null;
  }, [user]);

  useEffect(() => {
    dialogUid.current = syncPromptUid;
  }, [syncPromptUid]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void cloudSyncEnabled(user)
      .then((enabled) => {
        if (!active || currentUid.current !== user.uid) return;
        setSyncStateLoadedUid(user.uid);
        setSyncEnabledUid(enabled ? user.uid : null);
        setSyncErrorState((current) =>
          current?.uid === user.uid ? null : current,
        );
        if (enabled && getCloudSyncChoice(user.uid) !== "enabled")
          setCloudSyncChoice(user.uid, "enabled");
      })
      .catch((error: unknown) => {
        if (!active || currentUid.current !== user.uid) return;
        setSyncErrorState({
          uid: user.uid,
          message:
            error instanceof Error
              ? error.message
              : "Cloud sync settings could not be loaded. Please retry.",
          retry: "choice",
        });
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    const onGoogleSignIn = (event: Event) => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      const activeUser = (event as CustomEvent<{ user?: User }>).detail?.user;
      if (!activeUser) return;
      void (async () => {
        try {
          const accountChoice = await cloudSyncChoice(activeUser);
          const choice =
            accountChoice ?? getCloudSyncChoice(activeUser.uid);
          setSyncStateLoadedUid(activeUser.uid);
          setSyncErrorState((current) =>
            current?.uid === activeUser.uid ? null : current,
          );
          setSyncEnabledUid(
            accountChoice === "enabled" ? activeUser.uid : null,
          );
          if (accountChoice) setCloudSyncChoice(activeUser.uid, accountChoice);
          if (!choice) {
            openSyncPrompt(activeUser.uid);
          } else closeSyncPrompt();
        } catch (error) {
          if (
            currentUid.current === null ||
            currentUid.current === activeUser.uid
          ) {
            setSyncErrorState({
              uid: activeUser.uid,
              message:
                error instanceof Error
                  ? error.message
                  : "Your sync choice could not be checked. Retry from the Skill profile page.",
              retry: "choice",
            });
          }
        }
      })();
    };
    window.addEventListener(GOOGLE_SIGN_IN_COMPLETED_EVENT, onGoogleSignIn);
    return () =>
      window.removeEventListener(GOOGLE_SIGN_IN_COMPLETED_EVENT, onGoogleSignIn);
  }, []);

  useEffect(() => {
    const onSyncStatus = (event: Event) => {
      const detail = (event as CustomEvent<CloudSyncStatus>).detail;
      if (!detail || currentUid.current !== detail.uid) return;
      if (detail.state === "syncing") {
        setSyncErrorState((current) =>
          current?.uid === detail.uid ? null : current,
        );
        if (dialogUid.current === detail.uid) setSyncPhase("syncing");
      } else if (detail.state === "synced") {
        setSyncStateLoadedUid(detail.uid);
        setSyncEnabledUid(detail.uid);
        setSyncedUid(detail.uid);
        setSyncErrorState((current) =>
          current?.uid === detail.uid ? null : current,
        );
        if (dialogUid.current === detail.uid) closeSyncPrompt();
      } else {
        setSyncErrorState({
          uid: detail.uid,
          message: detail.message || "Cloud sync failed. Retry the operation.",
          retry: "sync",
        });
        if (dialogUid.current === detail.uid) setSyncPhase("error");
      }
    };
    window.addEventListener(CLOUD_SYNC_STATUS_EVENT, onSyncStatus);
    return () =>
      window.removeEventListener(CLOUD_SYNC_STATUS_EVENT, onSyncStatus);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (showSyncPrompt) {
      if (closeTimer.current !== null) {
        window.clearTimeout(closeTimer.current);
        closeTimer.current = null;
      }
      dialog.removeAttribute("data-closing");
      if (!dialog.open) dialog.showModal();
      return;
    }
    if (!dialog.open || closeTimer.current !== null) return;
    dialog.setAttribute("data-closing", "true");
    closeTimer.current = window.setTimeout(() => {
      if (dialog.open) dialog.close();
      dialog.removeAttribute("data-closing");
      closeTimer.current = null;
    }, SYNC_DIALOG_CLOSE_MS);
  }, [showSyncPrompt]);

  useEffect(
    () => () => {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
      if (dialogRef.current?.open) dialogRef.current.close();
    },
    [],
  );

  function openSyncPrompt(uid: string) {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    dialogRef.current?.removeAttribute("data-closing");
    setSyncPhase("consent");
    setSyncPromptUid(uid);
  }

  function closeSyncPrompt() {
    if (dialogRef.current?.open)
      dialogRef.current.setAttribute("data-closing", "true");
    setSyncPromptUid(null);
  }

  async function enableSync() {
    if (!user || syncBusy) return;
    setSyncBusy(true);
    setSyncErrorState(null);
    setSyncPhase("enabling");
    try {
      await enableCloudSync(user);
      if (currentUid.current !== user.uid) return;
      setCloudSyncChoice(user.uid, "enabled");
      setSyncEnabledUid(user.uid);
      setSyncedUid(null);
      setSyncPhase("syncing");
      window.dispatchEvent(new Event(CLOUD_SYNC_ENABLED_EVENT));
    } catch (error) {
      setSyncErrorState({
        uid: user.uid,
        message:
          error instanceof Error
            ? error.message
            : "Cloud sync could not be enabled. Please retry.",
        retry: "enable",
      });
      setSyncPhase("error");
    } finally {
      setSyncBusy(false);
    }
  }

  async function dismissSyncPrompt() {
    if (!user || syncBusy) return;
    setSyncBusy(true);
    setSyncErrorState(null);
    try {
      setCloudSyncChoice(user.uid, "dismissed");
      closeSyncPrompt();
    } catch (error) {
      setSyncErrorState({
        uid: user.uid,
        message:
          error instanceof Error
            ? error.message
            : "Your choice could not be saved. Please retry.",
        retry: "dismiss",
      });
      setSyncPhase("error");
      setSyncBusy(false);
      return;
    }
    try {
      await dismissCloudSync(user);
    } catch {
      if (currentUid.current === user.uid)
        setSyncErrorState({
            uid: user.uid,
            message:
              "Your choice was saved on this device, but not to your account. It may appear on other devices.",
            retry: "dismiss",
        });
    } finally {
      setSyncBusy(false);
    }
  }

  async function retrySync() {
    if (!user || syncBusy) return;
    const retry =
      syncErrorState?.uid === user.uid ? syncErrorState.retry : "choice";
    if (retry === "enable") {
      await enableSync();
      return;
    }
    if (retry === "sync") {
      setSyncErrorState(null);
      setSyncPhase("syncing");
      window.dispatchEvent(new Event(CLOUD_SYNC_RETRY_EVENT));
      return;
    }
    setSyncBusy(true);
    setSyncErrorState(null);
    try {
      if (retry === "dismiss") {
        setCloudSyncChoice(user.uid, "dismissed");
        await dismissCloudSync(user);
        closeSyncPrompt();
        return;
      }
      const accountChoice = await cloudSyncChoice(user);
      const choice = accountChoice ?? getCloudSyncChoice(user.uid);
      if (accountChoice) setCloudSyncChoice(user.uid, accountChoice);
      if (choice === "enabled") {
        if (accountChoice !== "enabled") await enableCloudSync(user);
        setCloudSyncChoice(user.uid, "enabled");
        setSyncStateLoadedUid(user.uid);
        setSyncEnabledUid(user.uid);
        setSyncPhase("syncing");
        window.dispatchEvent(new Event(CLOUD_SYNC_RETRY_EVENT));
      } else if (choice === "dismissed") {
        if (!accountChoice) await dismissCloudSync(user);
        setSyncStateLoadedUid(user.uid);
        closeSyncPrompt();
        setSyncEnabledUid(null);
      } else {
        openSyncPrompt(user.uid);
      }
    } catch (error) {
      setSyncErrorState({
        uid: user.uid,
        message:
          error instanceof Error
            ? error.message
            : "Your sync choice could not be checked. Retry.",
        retry,
      });
      if (showSyncPrompt) setSyncPhase("error");
    } finally {
      setSyncBusy(false);
    }
  }

  function closeSyncDialog() {
    if (
      syncBusy ||
      syncPhase === "enabling" ||
      syncPhase === "syncing"
    )
      return;
    if (syncPhase === "consent") {
      void dismissSyncPrompt();
      return;
    }
    closeSyncPrompt();
  }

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
    <>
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
          <>
            <p className={styles.authIdentity}>
              {user.displayName || user.email}
            </p>
            <p className={styles.profileSyncStatus}>
              {syncStateLoadedUid !== user.uid
                ? "Checking sync settings…"
                : syncEnabled
                  ? syncedUid === user.uid
                    ? "Reports synced"
                    : "Report sync enabled"
                  : "Report sync is off"}
            </p>
            {!syncEnabled && syncStateLoadedUid === user.uid && (
              <Button
                type="button"
                variant="secondary"
                disabled={syncBusy}
                onClick={() => {
                  setSyncErrorState(null);
                  openSyncPrompt(user.uid);
                }}
              >
                Enable report sync
              </Button>
            )}
          </>
        )}
        {(message || error) && (
          <p role="alert" className={styles.authStatus}>
            {message || error}
          </p>
        )}
        {syncError && !showSyncPrompt && (
          <div className={styles.profileSyncError}>
            <p role="alert">{syncError}</p>
            <Button
              type="button"
              variant="secondary"
              disabled={syncBusy}
              onClick={() => void retrySync()}
            >
              Retry sync
            </Button>
          </div>
        )}
      </div>
      <dialog
        ref={dialogRef}
        className={styles.syncDialog}
        aria-labelledby="sync-dialog-title"
        aria-describedby="sync-dialog-description"
        aria-busy={syncPhase === "enabling" || syncPhase === "syncing"}
        onCancel={(event) => {
          event.preventDefault();
          closeSyncDialog();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeSyncDialog();
        }}
      >
        <div className={styles.syncDialogContent}>
          <h2 id="sync-dialog-title">
            Sync saved reports to this account?
          </h2>
          <p id="sync-dialog-description">
            Saved reports include your CV text, job-description text, evidence,
            and plan. They sync to your Firebase profile across devices. PDF
            files stay in this browser and are never uploaded.
          </p>
          <ul>
            <li>Saved reports stay until you delete them or delete your account</li>
            <li>Original PDF files and drafts stay in this browser</li>
            <li>
              Enabling sync imports saved reports already in this browser,
              unless another account owns them
            </li>
          </ul>
          {syncPhase === "enabling" || syncPhase === "syncing" ? (
            <p className={styles.syncDialogProgress} role="status">
              <LoaderCircle size={18} aria-hidden="true" />
              {syncPhase === "enabling"
                ? "Enabling sync…"
                : "Syncing saved reports…"}
            </p>
          ) : syncPhase === "error" ? (
            <div className={styles.syncDialogError}>
              <p role="alert">{syncError || "Cloud sync failed. Retry."}</p>
              <div className={styles.syncActions}>
                <Button
                  type="button"
                  disabled={syncBusy}
                  onClick={() => void retrySync()}
                >
                  {syncBusy ? "Retrying…" : "Retry sync"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={syncBusy}
                  onClick={closeSyncPrompt}
                >
                  Close
                </Button>
              </div>
            </div>
          ) : (
            <div className={styles.syncActions}>
              <Button
                type="button"
                disabled={syncBusy}
                onClick={() => void enableSync()}
              >
                Enable sync
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={syncBusy}
                onClick={() => void dismissSyncPrompt()}
              >
                Not now
              </Button>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
