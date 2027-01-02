"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import {
  cloudSyncEnabled,
  CLOUD_SYNC_ENABLED_EVENT,
  CLOUD_SYNC_RETRY_EVENT,
  dispatchCloudSyncStatus,
  deleteCloudReports,
  PROFILE_CLEARED_EVENT,
  syncProfileData,
} from "@/lib/profile/cloud-sync";
import {
  REPORTS_DELETED_EVENT,
  REPORTS_SYNC_REQUEST_EVENT,
} from "@/lib/reports/storage";
import { useProfileAuth } from "./profile-auth";

type SyncAction =
  | { type: "sync" }
  | { type: "delete-reports" };
type QueuedAction = { user: User; action: SyncAction };

export function ProfileDataSync() {
  const { user, loading } = useProfileAuth();
  const [enabled, setEnabled] = useState(false);
  const [resolvedUid, setResolvedUid] = useState<string | null>(null);
  const queue = useRef<QueuedAction[]>([]);
  const running = useRef(false);
  const syncQueued = useRef(false);
  const currentUid = useRef<string | null>(null);
  const failedAction = useRef<QueuedAction | null>(null);

  const enqueue = useCallback((activeUser: User, action: SyncAction) => {
    if (action.type === "sync" && syncQueued.current) return;
    if (action.type === "sync") syncQueued.current = true;
    if (action.type === "sync")
      dispatchCloudSyncStatus({ uid: activeUser.uid, state: "syncing" });
    queue.current.push({ user: activeUser, action });
    if (running.current) return;
    running.current = true;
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
          }
          if (currentUid.current !== item.user.uid) continue;
          dispatchCloudSyncStatus({ uid: item.user.uid, state: "synced" });
          failedAction.current = null;
        } catch (error) {
          if (currentUid.current !== item.user.uid) continue;
          failedAction.current = item;
          dispatchCloudSyncStatus({
            uid: item.user.uid,
            state: "failed",
            message:
              error instanceof Error
                ? error.message
                : "Cloud sync could not finish. Retry the action.",
          });
          queue.current = [];
          syncQueued.current = false;
          break;
        }
      }
      running.current = false;
    })();
  }, []);

  const checkConsent = useCallback(
    async (activeUser: User) => {
      try {
        const consented = await cloudSyncEnabled(activeUser);
        if (currentUid.current !== activeUser.uid) return;
        setResolvedUid(activeUser.uid);
        setEnabled(consented);
        if (consented) enqueue(activeUser, { type: "sync" });
      } catch (error) {
        if (currentUid.current !== activeUser.uid) return;
        setResolvedUid(activeUser.uid);
        dispatchCloudSyncStatus({
          uid: activeUser.uid,
          state: "failed",
          message:
            error instanceof Error
              ? error.message
              : "Cloud sync settings could not be loaded. Retry.",
        });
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
          failedAction.current = {
            user,
            action: { type: "delete-reports" },
          };
          dispatchCloudSyncStatus({
            uid: user.uid,
            state: "failed",
            message:
              "The local reports were deleted, but account sync status could not be checked. The cloud copy may remain.",
          });
        });
    };
    const syncEnabled = () => void checkConsent(user);
    const retry = () => {
      const failedItem = failedAction.current;
      if (failedItem?.user.uid === user.uid) {
        enqueue(user, failedItem.action);
        return;
      }
      void checkConsent(user);
    };
    window.addEventListener(REPORTS_SYNC_REQUEST_EVENT, requestSync);
    window.addEventListener(REPORTS_DELETED_EVENT, deleteReports);
    window.addEventListener(CLOUD_SYNC_ENABLED_EVENT, syncEnabled);
    window.addEventListener(CLOUD_SYNC_RETRY_EVENT, retry);
    const profileCleared = () => {
      setEnabled(false);
    };
    window.addEventListener(PROFILE_CLEARED_EVENT, profileCleared);
    return () => {
      window.removeEventListener(REPORTS_SYNC_REQUEST_EVENT, requestSync);
      window.removeEventListener(REPORTS_DELETED_EVENT, deleteReports);
      window.removeEventListener(CLOUD_SYNC_ENABLED_EVENT, syncEnabled);
      window.removeEventListener(CLOUD_SYNC_RETRY_EVENT, retry);
      window.removeEventListener(PROFILE_CLEARED_EVENT, profileCleared);
    };
  }, [user, enabled, resolvedUid, enqueue, checkConsent]);

  return null;
}
