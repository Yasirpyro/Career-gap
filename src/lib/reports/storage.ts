import { z } from "zod";
import {
  inputSchema,
  requirementSchema,
  matchSchema,
  roadmapTaskSchema,
} from "../schemas";
import { matchOutputSchema } from "../schemas/routes";
import { computeReadiness } from "../engine/readiness";
import { verifyEvidence } from "../engine/evidence";
import resources from "../../data/resources.json";

export const savedReportSchema = inputSchema
  .extend({
    id: z.string().min(1),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime().optional(),
    jobTitle: z.string(),
    company: z.string(),
    requirements: z.array(requirementSchema).min(1),
    matches: matchOutputSchema.shape.matches,
    effortEstimates: matchOutputSchema.shape.effortEstimates,
    corrections: z.record(z.string(), matchSchema).default({}),
    roadmap: z.array(roadmapTaskSchema).default([]),
  })
  .superRefine((report, ctx) => {
    const ids = new Set(report.requirements.map((r) => r.id));
    for (const [id, match] of Object.entries(report.corrections)) {
      if (
        !ids.has(id) ||
        match.requirementId !== id ||
        match.source !== "user-confirmed"
      ) {
        ctx.addIssue({ code: "custom", message: "Invalid saved correction." });
      }
    }
    for (const match of report.matches) {
      if (
        match.evidence &&
        verifyEvidence(report.cvText, match.evidence) === null
      ) {
        ctx.addIssue({
          code: "custom",
          message: "Saved evidence does not match the CV.",
        });
      }
    }
    try {
      computeReadiness(
        report.requirements,
        report.matches.map((m) => report.corrections[m.requirementId] ?? m),
        report.effortEstimates,
      );
    } catch {
      ctx.addIssue({
        code: "custom",
        message: "Saved assessments are incomplete.",
      });
    }
    const resourceIds = new Set(resources.map((r) => r.id));
    for (const task of report.roadmap) {
      if (
        task.resourceIds.some((id) => !resourceIds.has(id)) ||
        task.requirementIds.some((id) => !ids.has(id))
      ) {
        ctx.addIssue({
          code: "custom",
          message:
            "Saved roadmap references unknown resources or requirements.",
        });
      }
    }
    if (report.roadmap.length) {
      for (let day = 1; day <= 14; day++) {
        const tasks = report.roadmap.filter((t) => t.day === day);
        if (
          !tasks.length ||
          tasks.reduce((sum, t) => sum + t.durationMinutes, 0) >
            report.hoursPerDay * 60
        ) {
          ctx.addIssue({
            code: "custom",
            message: "Saved roadmap does not fit the daily budget.",
          });
        }
      }
    }
  });
export type SavedReport = z.infer<typeof savedReportSchema>;
export const REPORTS_KEY = "careergap.reports.v1";
const REPORT_SYNC_OWNERS_KEY = "careergap.report-sync-owners.v1";
export const REPORTS_SYNC_REQUEST_EVENT = "careergap:reports-sync-request";
export const REPORTS_UPDATED_EVENT = "careergap:reports-updated";
export const REPORTS_DELETED_EVENT = "careergap:reports-deleted";
function dispatchReportEvent(name: string): void {
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function")
    window.dispatchEvent(new Event(name));
}
const envelope = z.object({
  version: z.literal(1),
  reports: z.array(savedReportSchema),
});
const reportOwnersSchema = z.record(z.string(), z.string().min(1));

function loadReportOwners(): Record<string, string> {
  const text = window.localStorage.getItem(REPORT_SYNC_OWNERS_KEY);
  if (text === null) return {};
  try {
    return reportOwnersSchema.parse(JSON.parse(text));
  } catch {
    throw new Error(
      "Saved report account ownership could not be read. Resolve this before syncing to another account.",
    );
  }
}

export function loadReports(): SavedReport[] {
  const text = window.localStorage.getItem(REPORTS_KEY);
  if (text === null) return [];
  try {
    return envelope.parse(JSON.parse(text)).reports;
  } catch {
    throw new Error(
      "Saved reports could not be read. You can delete saved reports to start again.",
    );
  }
}
export function saveReport(report: SavedReport): void {
  const validated = savedReportSchema.parse({
    ...report,
    updatedAt: new Date().toISOString(),
  });
  const existing = loadReports();
  saveReports(
    [validated, ...existing.filter((r) => r.id !== validated.id)],
    false,
  );
  dispatchReportEvent(REPORTS_SYNC_REQUEST_EVENT);
}
export function saveReports(
  reports: SavedReport[],
  notify = true,
): void {
  const validated = reports.map((report) => savedReportSchema.parse(report));
  try {
    window.localStorage.setItem(
      REPORTS_KEY,
      JSON.stringify({ version: 1, reports: validated }),
    );
  } catch {
    throw new Error(
      "This browser could not save the report. Free browser storage or allow local storage, then retry.",
    );
  }
  if (notify) dispatchReportEvent(REPORTS_UPDATED_EVENT);
}
export function mergeSavedReports(
  local: SavedReport[],
  cloud: SavedReport[],
): SavedReport[] {
  const merged = new Map<string, SavedReport>();
  for (const report of [...cloud, ...local]) {
    const previous = merged.get(report.id);
    const reportTime = report.updatedAt || report.createdAt;
    const previousTime = previous
      ? previous.updatedAt || previous.createdAt
      : "";
    if (!previous || reportTime >= previousTime) merged.set(report.id, report);
  }
  return [...merged.values()].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}
export function reportsForSync(
  reports: SavedReport[],
  uid: string,
): SavedReport[] {
  const owners = loadReportOwners();
  return reports.filter((report) => !owners[report.id] || owners[report.id] === uid);
}
export function markReportsSynced(reports: SavedReport[], uid: string): void {
  const owners = loadReportOwners();
  for (const report of reports) owners[report.id] = uid;
  try {
    window.localStorage.setItem(REPORT_SYNC_OWNERS_KEY, JSON.stringify(owners));
  } catch {
    throw new Error(
      "Report sync ownership could not be saved. Retry before using another account.",
    );
  }
}
export function deleteReports(): void {
  window.localStorage.removeItem(REPORTS_KEY);
  window.localStorage.removeItem(REPORT_SYNC_OWNERS_KEY);
  dispatchReportEvent(REPORTS_DELETED_EVENT);
}
