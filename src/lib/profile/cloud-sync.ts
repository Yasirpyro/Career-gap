"use client";
import type { User } from "firebase/auth";
import { z } from "zod";
import { profileRequest } from "@/lib/auth/client";
import {
  loadReports,
  mergeSavedReports,
  REPORTS_UPDATED_EVENT,
  saveReports,
  markReportsSynced,
  reportsForSync,
  savedReportSchema,
  type SavedReport,
} from "@/lib/reports/storage";

const syncStateSchema = z.object({
  enabled: z.boolean(),
  choice: z.enum(["enabled", "dismissed"]).nullable().optional(),
});
const reportsResponseSchema = z.object({
  reports: z.array(
    z.object({
      report: savedReportSchema,
      updatedAt: z.iso.datetime(),
    }),
  ),
});
const savedCountSchema = z.object({ saved: z.number() });
type ReportEntry = { report: SavedReport; updatedAt: string };
export const PROFILE_CLEARED_EVENT = "careergap:profile-cleared";
export const CLOUD_SYNC_ENABLED_EVENT = "careergap:cloud-sync-enabled";
export const CLOUD_SYNC_RETRY_EVENT = "careergap:cloud-sync-retry";
export const CLOUD_SYNC_STATUS_EVENT = "careergap:cloud-sync-status";
export type CloudSyncStatus = {
  uid: string;
  state: "syncing" | "synced" | "failed";
  message?: string;
};

export function dispatchCloudSyncStatus(detail: CloudSyncStatus): void {
  window.dispatchEvent(
    new CustomEvent<CloudSyncStatus>(CLOUD_SYNC_STATUS_EVENT, { detail }),
  );
}

function ensureCurrentUser(isCurrentUser: () => boolean): void {
  if (!isCurrentUser())
    throw new Error("Cloud sync stopped because the signed-in account changed.");
}

export async function cloudSyncEnabled(user: User): Promise<boolean> {
  return syncStateSchema.parse(await profileRequest(user, "/sync")).enabled;
}

export async function cloudSyncChoice(
  user: User,
): Promise<"enabled" | "dismissed" | null> {
  const state = syncStateSchema.parse(await profileRequest(user, "/sync"));
  return state.choice ?? (state.enabled ? "enabled" : null);
}

export async function enableCloudSync(user: User): Promise<void> {
  await profileRequest(user, "/sync", "POST", { consent: true });
}

export async function dismissCloudSync(user: User): Promise<void> {
  await profileRequest(user, "/sync", "POST", { choice: "dismissed" });
}

export async function syncProfileData(
  user: User,
  isCurrentUser: () => boolean = () => true,
): Promise<void> {
  ensureCurrentUser(isCurrentUser);
  const reportResponse = reportsResponseSchema.parse(
    await profileRequest(user, "/reports"),
  );
  ensureCurrentUser(isCurrentUser);
  const localReports = loadReports();
  const localForUser = reportsForSync(localReports, user.uid);
  const cloudReports = reportResponse.reports.map(({ report, updatedAt }) =>
    savedReportSchema.parse({ ...report, updatedAt }),
  );
  const mergedReports = mergeSavedReports(localForUser, cloudReports);
  markReportsSynced([...cloudReports, ...mergedReports], user.uid);
  ensureCurrentUser(isCurrentUser);
  const localForUserIds = new Set(localForUser.map((report) => report.id));
  const mergedIds = new Set(mergedReports.map((report) => report.id));
  saveReports(
    [
      ...localReports.filter(
        (report) =>
          !localForUserIds.has(report.id) &&
          !mergedIds.has(report.id),
      ),
      ...mergedReports,
    ],
    false,
  );
  let batch: ReportEntry[] = [];
  let batchBytes = 0;
  for (const report of mergedReports) {
    const entry = {
      report,
      updatedAt: report.updatedAt || report.createdAt,
    };
    const bytes = new TextEncoder().encode(JSON.stringify(entry)).byteLength;
    if (bytes > 1_500_000)
      throw new Error("A saved report is too large to sync.");
    if (batch.length === 10 || batchBytes + bytes > 1_500_000) {
      ensureCurrentUser(isCurrentUser);
      await saveReportBatch(user, batch);
      ensureCurrentUser(isCurrentUser);
      batch = [];
      batchBytes = 0;
    }
    batch.push(entry);
    batchBytes += bytes;
  }
  if (batch.length) {
    ensureCurrentUser(isCurrentUser);
    await saveReportBatch(user, batch);
  }
  ensureCurrentUser(isCurrentUser);
  window.dispatchEvent(new Event(REPORTS_UPDATED_EVENT));
}

async function saveReportBatch(
  user: User,
  reports: ReportEntry[],
): Promise<void> {
  savedCountSchema.parse(
    await profileRequest(user, "/reports", "PUT", { reports }),
  );
}

export async function deleteCloudReports(user: User): Promise<void> {
  await profileRequest(user, "/reports", "DELETE");
}
