"use client";
import type { User } from "firebase/auth";
import { z } from "zod";
import {
  clientStorage,
  cloudFile,
  profileRequest,
} from "@/lib/auth/client";
import {
  getSavedCv,
  listSavedCvs,
  markCvSynced,
  saveCv,
  cvsForSync,
  CVS_UPDATED_EVENT,
} from "@/lib/pdf/library";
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
import { cloudCvInputSchema, cloudCvSchema } from "./schema";

const syncStateSchema = z.object({ enabled: z.boolean() });
const reportsResponseSchema = z.object({
  reports: z.array(
    z.object({
      report: savedReportSchema,
      updatedAt: z.iso.datetime(),
    }),
  ),
});
const savedCountSchema = z.object({ saved: z.number() });
const cvsResponseSchema = z.object({ cvs: z.array(cloudCvSchema) });
const readyResponseSchema = z.object({ ready: z.number() });
const MAX_CV_BYTES = 5 * 1024 * 1024;
type ReportEntry = { report: SavedReport; updatedAt: string };
export const PROFILE_CLEARED_EVENT = "careergap:profile-cleared";
const FILE_PATH = (uid: string, slot: number) =>
  `users/${uid}/cvs/${slot}/cv.pdf`;

function ensureCurrentUser(isCurrentUser: () => boolean): void {
  if (!isCurrentUser())
    throw new Error("Cloud sync stopped because the signed-in account changed.");
}

export async function cloudSyncEnabled(user: User): Promise<boolean> {
  return syncStateSchema.parse(await profileRequest(user, "/sync")).enabled;
}

export async function enableCloudSync(user: User): Promise<void> {
  await profileRequest(user, "/sync", "POST", { consent: true });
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
  await syncCvs(user, isCurrentUser);
}

async function saveReportBatch(
  user: User,
  reports: ReportEntry[],
): Promise<void> {
  savedCountSchema.parse(
    await profileRequest(user, "/reports", "PUT", { reports }),
  );
}

async function syncCvs(
  user: User,
  isCurrentUser: () => boolean,
): Promise<void> {
  ensureCurrentUser(isCurrentUser);
  const remoteResponse = cvsResponseSchema.parse(
    await profileRequest(user, "/cvs"),
  );
  ensureCurrentUser(isCurrentUser);
  const remote = new Map(
    remoteResponse.cvs.map((cv) => [cv.id, cv] as const),
  );
  let local = await listSavedCvs();
  for (const cv of remote.values()) {
    const localCv = local.find((item) => item.id === cv.id);
    if (
      localCv &&
      (!localCv.syncOwnerUid || localCv.syncOwnerUid === user.uid)
    ) {
      ensureCurrentUser(isCurrentUser);
      await markCvSynced(cv.id, user.uid);
      continue;
    }
    if (cv.status === "ready")
      await importCloudCv(user, cv, isCurrentUser);
  }
  ensureCurrentUser(isCurrentUser);
  local = await listSavedCvs();
  const localById = new Map(
    cvsForSync(local, user.uid).map((cv) => [cv.id, cv] as const),
  );
  const localForUserNow = [...localById.values()];
  const missing = localForUserNow.filter((cv) => !remote.has(cv.id));
  if (missing.length > 10)
    throw new Error(
      "Your account can sync up to 10 PDF CVs. Remove some saved PDFs before syncing.",
    );
  const changedExisting = localForUserNow.filter((cv) => {
    const saved = remote.get(cv.id);
    return (
      saved &&
      (saved.status === "pending" ||
        saved.name !== cv.name ||
        saved.size !== cv.size ||
        saved.savedAt !== cv.savedAt)
    );
  });
  for (let index = 0; index < changedExisting.length; index += 10) {
    ensureCurrentUser(isCurrentUser);
    const inputs = await Promise.all(
      changedExisting.slice(index, index + 10).map(async (cv) => {
        const saved = await getSavedCv(cv.id);
        return cloudCvInputSchema.parse({
          id: cv.id,
          name: cv.name,
          size: cv.size,
          savedAt: cv.savedAt,
          text: saved.text,
        });
      }),
    );
    ensureCurrentUser(isCurrentUser);
    await Promise.all(
      changedExisting
        .slice(index, index + 10)
        .map((cv) => markCvSynced(cv.id, user.uid)),
    );
    const response = cvsResponseSchema.parse(
      await profileRequest(user, "/cvs", "POST", { cvs: inputs }),
    );
    ensureCurrentUser(isCurrentUser);
    for (const cv of response.cvs) remote.set(cv.id, cv);
  }
  if (missing.length) {
    ensureCurrentUser(isCurrentUser);
    const inputs = await Promise.all(
      missing.map(async (cv) => {
        const saved = await getSavedCv(cv.id);
        return cloudCvInputSchema.parse({
          id: cv.id,
          name: cv.name,
          size: cv.size,
          savedAt: cv.savedAt,
          text: saved.text,
        });
      }),
    );
    ensureCurrentUser(isCurrentUser);
    await Promise.all(missing.map((cv) => markCvSynced(cv.id, user.uid)));
    const response = cvsResponseSchema.parse(
      await profileRequest(user, "/cvs", "POST", { cvs: inputs }),
    );
    ensureCurrentUser(isCurrentUser);
    for (const cv of response.cvs) remote.set(cv.id, cv);
  }
  const pending = [...remote.values()].filter(
    (cv) => cv.status === "pending" && localById.has(cv.id),
  );
  for (const cv of pending) {
    ensureCurrentUser(isCurrentUser);
    const saved = await getSavedCv(cv.id);
    if (saved.file.size !== cv.size)
      throw new Error(
        `The saved PDF "${cv.name}" changed during sync. Retry the upload.`,
      );
    await cloudFile.uploadBytes(
      cloudFile.ref(clientStorage(), FILE_PATH(user.uid, cv.slot)),
      saved.file,
      { contentType: "application/pdf" },
    );
    ensureCurrentUser(isCurrentUser);
  }
  if (pending.length) {
    ensureCurrentUser(isCurrentUser);
    readyResponseSchema.parse(
      await profileRequest(user, "/cvs", "PATCH", {
        ids: pending.map((cv) => cv.id),
      }),
    );
    ensureCurrentUser(isCurrentUser);
  }
  if ([...remote.values()].some((cv) => cv.status === "pending" && !localById.has(cv.id)))
    throw new Error(
      "A PDF upload is incomplete. Retry sync from the browser where that PDF was saved.",
    );
  window.dispatchEvent(new Event(CVS_UPDATED_EVENT));
}

async function importCloudCv(
  user: User,
  cv: z.infer<typeof cloudCvSchema>,
  isCurrentUser: () => boolean,
): Promise<void> {
  const blob = await cloudFile.getBlob(
    cloudFile.ref(clientStorage(), FILE_PATH(user.uid, cv.slot)),
    MAX_CV_BYTES,
  );
  ensureCurrentUser(isCurrentUser);
  if (blob.size !== cv.size)
    throw new Error(
      `The saved PDF "${cv.name}" is incomplete in cloud storage. Retry syncing.`,
    );
  const file = new File([blob], cv.name, { type: "application/pdf" });
  const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  const id = Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  if (id !== cv.id)
    throw new Error(
      `The saved PDF "${cv.name}" failed its integrity check and was not imported.`,
    );
  ensureCurrentUser(isCurrentUser);
  const saved = await saveCv(file, cv.text, {
    savedAt: cv.savedAt,
    notify: false,
    syncOwnerUid: user.uid,
  });
  if (saved.id !== cv.id)
    throw new Error("The saved PDF could not be imported.");
}

export async function deleteCloudReports(user: User): Promise<void> {
  await profileRequest(user, "/reports", "DELETE");
}

function isStorageObjectMissing(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "storage/object-not-found"
  );
}

async function deleteCloudCvFile(
  user: User,
  slot: number,
): Promise<void> {
  try {
    await cloudFile.deleteObject(
      cloudFile.ref(clientStorage(), FILE_PATH(user.uid, slot)),
    );
  } catch (error) {
    if (!isStorageObjectMissing(error)) throw error;
  }
}

export async function deleteCloudCv(
  user: User,
  id: string,
): Promise<void> {
  const response = cvsResponseSchema.parse(await profileRequest(user, "/cvs"));
  const cv = response.cvs.find((item) => item.id === id);
  if (!cv) return;
  await deleteCloudCvFile(user, cv.slot);
  await profileRequest(
    user,
    `/cvs?id=${encodeURIComponent(id)}`,
    "DELETE",
  );
}

export async function deleteAllCloudCvs(user: User): Promise<void> {
  if (!(await cloudSyncEnabled(user))) return;
  const response = cvsResponseSchema.parse(await profileRequest(user, "/cvs"));
  for (const cv of response.cvs) await deleteCloudCvFile(user, cv.slot);
  if (response.cvs.length)
    await profileRequest(user, "/cvs", "DELETE");
}
