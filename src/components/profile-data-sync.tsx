"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import {
  cloudSyncEnabled,
  deleteCloudCv,
  deleteCloudReports,
  enableCloudSync,
  PROFILE_CLEARED_EVENT,
  syncProfileData,
} from "@/lib/profile/cloud-sync";
import {
  CV_DELETE_REQUEST_EVENT,
  CV_SYNC_REQUEST_EVENT,
} from "@/lib/pdf/library";
import {
  REPORTS_DELETED_EVENT,
  REPORTS_SYNC_REQUEST_EVENT,
} from "@/lib/reports/storage";
import { useProfileAuth } from "./profile-auth";
import { Button } from "./ui/button";
import styles from "./screens.module.css";

type SyncAction =
  | { type: "sync" }
  | { type: "delete-reports" }
  | { type: "delete-cv"; id: string };
type QueuedAction = { user: User; action: SyncAction };

export function ProfileDataSync() {
  const { user, loading } = useProfileAuth();
  const [enabled, setEnabled] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [busy, setBusy] = useState(false);
  const [enabling, setEnabling] = useState(false);
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState("");
  const [resolvedUid, setResolvedUid] = useState<string | null>(null);
  const queue = useRef<QueuedAction[]>([]);
  const running = useRef(false);
  const syncQueued = useRef(false);
  const currentUid = useRef<string | null>(null);
  const failedAction = useRef<QueuedAction | null>(null);

  const enqueue = useCallback((activeUser: User, action: SyncAction) => {
    if (action.type === "sync" && syncQueued.current) return;
    if (action.type === "sync") syncQueued.current = true;
    queue.current.push({ user: activeUser, action });
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setStatus("Syncing saved reports and PDFs…");
    void (async () => {
      while (queue.current.length) {
        const item = queue.current.shift()!;
        if (item.action.type === "sync") syncQueued.current = false;
        if (currentUid.current !== item.user.uid) continue;
        try {
          if (item.action.type === "sync") {
            await syncProfileData(
              item.user,
              () => currentUid.current === item.user.uid,
            );
          } else if (item.action.type === "delete-reports") {
            await deleteCloudReports(item.user);
          } else {
            await deleteCloudCv(item.user, item.action.id);
          }
          if (currentUid.current !== item.user.uid) continue;
          setStatus(
            item.action.type === "sync"
              ? "Your saved reports and PDFs are synced to this account."
              : item.action.type === "delete-reports"
                ? "Saved report copies were removed from your account."
                : "The saved PDF was removed from your account.",
          );
          failedAction.current = null;
          setFailed(false);
        } catch (error) {
          if (currentUid.current !== item.user.uid) continue;
          failedAction.current = item;
          setFailed(true);
          setStatus(
            error instanceof Error
              ? error.message
              : "Cloud sync could not finish. Retry the action.",
          );
          queue.current = [];
          syncQueued.current = false;
          break;
        }
      }
      running.current = false;
      setBusy(false);
    })();
  }, []);

  const checkConsent = useCallback(
    async (activeUser: User) => {
      try {
        const consented = await cloudSyncEnabled(activeUser);
        if (currentUid.current !== activeUser.uid) return;
        setResolvedUid(activeUser.uid);
        setStatus("");
        setFailed(false);
        setEnabled(consented);
        if (consented) {
          setShowPrompt(false);
          enqueue(activeUser, { type: "sync" });
        } else {
          let dismissed = false;
          try {
            dismissed =
              window.sessionStorage.getItem(
                `careergap.cloud-sync-dismissed.${activeUser.uid}`,
              ) === "true";
          } catch {
            dismissed = false;
          }
          setShowPrompt(!dismissed);
        }
      } catch (error) {
        if (currentUid.current !== activeUser.uid) return;
        setResolvedUid(activeUser.uid);
        setFailed(true);
        setStatus(
          error instanceof Error
            ? error.message
            : "Cloud sync settings could not be loaded. Retry.",
        );
      }
    },
    [enqueue],
  );

  useEffect(() => {
    if (loading) return;
    currentUid.current = user?.uid ?? null;
    queue.current = [];
    syncQueued.current = false;
    failedAction.current = null;
    if (!user) return;
    const timer = window.setTimeout(() => void checkConsent(user), 0);
    return () => window.clearTimeout(timer);
  }, [user, loading, checkConsent]);

  useEffect(() => {
    if (!user) return;
    const requestSync = () => {
      if (enabled && resolvedUid === user.uid)
        enqueue(user, { type: "sync" });
    };
    const deleteReports = () => {
      void cloudSyncEnabled(user)
        .then((consented) => {
          if (consented) enqueue(user, { type: "delete-reports" });
        })
        .catch(() => {
          setFailed(true);
          setStatus(
            "The local reports were deleted, but account sync status could not be checked. The cloud copy may remain.",
          );
        });
    };
    const deleteCv = (event: Event) => {
      const id = (event as CustomEvent<{ id?: unknown }>).detail?.id;
      if (typeof id !== "string") return;
      void cloudSyncEnabled(user)
        .then((consented) => {
          if (consented) enqueue(user, { type: "delete-cv", id });
        })
        .catch(() => {
          setFailed(true);
          setStatus(
            "The local PDF was removed, but account sync status could not be checked. The cloud copy may remain.",
          );
        });
    };
    window.addEventListener(REPORTS_SYNC_REQUEST_EVENT, requestSync);
    window.addEventListener(CV_SYNC_REQUEST_EVENT, requestSync);
    window.addEventListener(REPORTS_DELETED_EVENT, deleteReports);
    window.addEventListener(CV_DELETE_REQUEST_EVENT, deleteCv);
    const profileCleared = () => {
      setEnabled(false);
      setShowPrompt(false);
      setFailed(false);
      setStatus("Cloud profile cleared. Your local reports and PDFs remain.");
    };
    window.addEventListener(PROFILE_CLEARED_EVENT, profileCleared);
    return () => {
      window.removeEventListener(REPORTS_SYNC_REQUEST_EVENT, requestSync);
      window.removeEventListener(CV_SYNC_REQUEST_EVENT, requestSync);
      window.removeEventListener(REPORTS_DELETED_EVENT, deleteReports);
      window.removeEventListener(CV_DELETE_REQUEST_EVENT, deleteCv);
      window.removeEventListener(PROFILE_CLEARED_EVENT, profileCleared);
    };
  }, [user, enabled, resolvedUid, enqueue]);

  async function enableSync() {
    if (!user || busy) return;
    setEnabling(true);
    setStatus("");
    setFailed(false);
    try {
      await enableCloudSync(user);
      if (currentUid.current !== user.uid) return;
      setEnabled(true);
      setShowPrompt(false);
      try {
        window.sessionStorage.removeItem(
          `careergap.cloud-sync-dismissed.${user.uid}`,
        );
      } catch {
        // Sync consent is stored in the account; session storage is only for dismissing this prompt.
      }
      enqueue(user, { type: "sync" });
    } catch (error) {
      setFailed(true);
      setStatus(
        error instanceof Error
          ? error.message
          : "Cloud sync could not be enabled. Please retry.",
      );
    } finally {
      setEnabling(false);
    }
  }

  function dismissPrompt() {
    if (!user) return;
    try {
      window.sessionStorage.setItem(
        `careergap.cloud-sync-dismissed.${user.uid}`,
        "true",
      );
    } catch {
      // Dismissing the prompt does not affect local data or account consent.
    }
    setShowPrompt(false);
  }

  function retry() {
    if (!user) return;
    if (failedAction.current) {
      enqueue(user, failedAction.current.action);
      return;
    }
    void checkConsent(user);
  }

  if (!user || resolvedUid !== user.uid || (!showPrompt && !status))
    return null;
  return (
    <section
      className={styles.syncNotice}
      aria-label="Account data sync"
      aria-live={failed ? "assertive" : "polite"}
    >
      {showPrompt ? (
        <>
          <h2>Sync reports and PDFs across devices?</h2>
          <p>
            This stores saved reports, including CV and job-description text,
            and original PDF CVs in your Firebase profile. You can sync up to
            10 PDFs or 50 MB total, with a 5 MB per-file limit. Saved items stay
            until you delete them or your account. Drafts are not uploaded.
            Enabling sync imports saved reports and PDFs from this browser
            unless they are linked to another account.
          </p>
          <div className={styles.syncActions}>
            <Button
              type="button"
              disabled={busy || enabling}
              onClick={() => void enableSync()}
            >
              {enabling
                ? "Enabling sync…"
                : "Enable sync and import saved items"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy || enabling}
              onClick={dismissPrompt}
            >
              Not now
            </Button>
          </div>
        </>
      ) : (
        <>
          <p role={failed ? "alert" : "status"}>
            {busy ? "Syncing saved reports and PDFs…" : status}
          </p>
          {failed && (
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={retry}
            >
              Retry
            </Button>
          )}
        </>
      )}
    </section>
  );
}
