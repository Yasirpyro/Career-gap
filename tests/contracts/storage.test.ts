import { beforeEach, afterEach, expect, it, vi } from "vitest";
import sample from "../../src/data/sample-analysis.json";
import {
  loadReports,
  saveReport,
  deleteReports,
  REPORTS_KEY,
  savedReportSchema,
  mergeSavedReports,
  markReportsSynced,
  reportsForSync,
  type SavedReport,
} from "../../src/lib/reports/storage";
import { cvsForSync } from "../../src/lib/pdf/library";

const report: SavedReport = savedReportSchema.parse({
  ...sample,
  corrections: {},
  effortEstimates: sample.requirements.map((r) => ({
    requirementId: r.id,
    estimatedHours: 4,
    provableByProject: !r.mandatory,
  })),
  roadmap: [],
});
let data: Map<string, string>;
beforeEach(() => {
  data = new Map();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
      removeItem: (key: string) => data.delete(key),
    },
  });
});
afterEach(() => vi.unstubAllGlobals());
it("updates one report and preserves unrelated browser data", () => {
  data.set("other-app", "keep");
  saveReport(report);
  saveReport({ ...report, company: "Updated" });
  expect(loadReports()).toHaveLength(1);
  expect(loadReports()[0].company).toBe("Updated");
  deleteReports();
  expect(loadReports()).toEqual([]);
  expect(data.get("other-app")).toBe("keep");
});
it("preserves corrections and rejects invented CV evidence", () => {
  const original = report.matches[0];
  const correction = {
    ...original,
    status: "missing" as const,
    source: "user-confirmed" as const,
    evidence: null,
  };
  saveReport({
    ...report,
    corrections: { [original.requirementId]: correction },
  });
  expect(loadReports()[0].corrections[original.requirementId]).toEqual(
    correction,
  );
  expect(() =>
    saveReport({
      ...report,
      matches: report.matches.map((m) =>
        m.evidence ? { ...m, evidence: "Invented quote" } : m,
      ),
    }),
  ).toThrow();
});
it("keeps corrupt data intact until explicit deletion", () => {
  data.set(REPORTS_KEY, "broken");
  expect(() => loadReports()).toThrow();
  expect(() => saveReport(report)).toThrow();
  expect(data.get(REPORTS_KEY)).toBe("broken");
  deleteReports();
  expect(loadReports()).toEqual([]);
});
it("reports storage quota errors", () => {
  window.localStorage.setItem = () => {
    throw new Error("QuotaExceededError");
  };
  expect(() => saveReport(report)).toThrow("could not save");
});

it("merges account reports by latest edit while preserving independent reports", () => {
  const cloud = {
    ...report,
    company: "Cloud copy",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
  const local = {
    ...report,
    company: "Local edit",
    updatedAt: "2026-01-02T00:00:00.000Z",
  };
  const other = { ...report, id: "another-report" };
  expect(mergeSavedReports([local, other], [cloud])).toEqual([local, other]);
});

it("keeps reports synced to another account out of this account's import", () => {
  const accountAReport = { ...report, id: "account-a-report" };
  markReportsSynced([accountAReport], "account-a");
  expect(reportsForSync([report, accountAReport], "account-b")).toEqual([
    report,
  ]);
  expect(reportsForSync([report, accountAReport], "account-a")).toEqual([
    report,
    accountAReport,
  ]);
});

it("clears report ownership when saved reports are explicitly deleted", () => {
  markReportsSynced([report], "account-a");
  deleteReports();
  expect(reportsForSync([report], "account-b")).toEqual([report]);
});

it("does not import PDFs previously synced to another account", () => {
  const cvs = [
    { id: "guest-cv", name: "guest.pdf", size: 10, savedAt: report.createdAt },
    {
      id: "account-a-cv",
      name: "account-a.pdf",
      size: 10,
      savedAt: report.createdAt,
      syncOwnerUid: "account-a",
    },
  ];
  expect(cvsForSync(cvs, "account-b")).toEqual([cvs[0]]);
  expect(cvsForSync(cvs, "account-a")).toEqual(cvs);
});

it("reads existing sample tasks and retains completion snapshots", () => {
  const snapshot = savedReportSchema.parse({
    ...report,
    roadmap: sample.roadmap.map((t, i) => ({ ...t, completed: i === 0 })),
  });
  saveReport(snapshot);
  expect(loadReports()[0].roadmap).toHaveLength(14);
  expect(loadReports()[0].roadmap[0].completed).toBe(true);
  expect(loadReports()[0].roadmap[0].requirementIds).toEqual([]);
});
