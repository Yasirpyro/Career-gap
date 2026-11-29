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
const envelope = z.object({
  version: z.literal(1),
  reports: z.array(savedReportSchema),
});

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
  const validated = savedReportSchema.parse(report);
  const existing = loadReports();
  const reports = [validated, ...existing.filter((r) => r.id !== validated.id)];
  try {
    window.localStorage.setItem(
      REPORTS_KEY,
      JSON.stringify({ version: 1, reports }),
    );
  } catch {
    throw new Error(
      "This browser could not save the report. Free browser storage or allow local storage, then retry.",
    );
  }
}
export function deleteReports(): void {
  window.localStorage.removeItem(REPORTS_KEY);
}
