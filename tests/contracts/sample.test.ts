import { describe, expect, it } from "vitest";
import {
  analysisSchema,
  inputSchema,
  matchSchema,
  resourceSchema,
} from "../../src/lib/schemas";
import sample from "../../src/data/sample-analysis.json";
import resources from "../../src/data/resources.json";
import { scoringConfig } from "../../src/lib/engine/config";

describe("Sprint 0 sample report", () => {
  const report = analysisSchema.parse(sample);
  const catalog = resourceSchema.array().parse(resources);
  it("accounts for every requirement and quotes the supplied CV", () => {
    expect(report.matches.map((m) => m.requirementId).sort()).toEqual(
      report.requirements.map((r) => r.id).sort(),
    );
    expect(report.coverage.total).toBe(report.requirements.length);
    expect(report.coverage.unknown).toBe(
      report.matches.filter((m) => m.status === "unknown").length,
    );
    for (const match of report.matches) {
      if (match.evidence) expect(report.cvText).toContain(match.evidence);
    }
  });
  it("displays the weighted score for this fixture", () => {
    const scores = ["required", "preferred"].map((group) => {
      const ids = report.requirements
        .filter((r) => r.importance === group)
        .map((r) => r.id);
      const known = report.matches.filter(
        (m) => ids.includes(m.requirementId) && m.status !== "unknown",
      );
      return (
        (100 *
          known.reduce(
            (sum, m) => sum + (scoringConfig.credit[m.status] ?? 0),
            0,
          )) /
        known.length
      );
    });
    expect(scores).toEqual([report.requiredScore, report.preferredScore]);
    expect(report.readinessScore).toBeCloseTo(
      scores[0] * scoringConfig.weights.required +
        scores[1] * scoringConfig.weights.preferred,
    );
  });
  it("provides 14 budgeted days and valid learning resources", () => {
    const ids = catalog.map((r) => r.id);
    for (let day = 1; day <= 14; day++) {
      const tasks = report.roadmap.filter((t) => t.day === day);
      expect(tasks.length).toBeGreaterThan(0);
      expect(
        tasks.reduce((sum, t) => sum + t.durationMinutes, 0),
      ).toBeLessThanOrEqual(report.hoursPerDay * 60);
      for (const task of tasks)
        for (const id of task.resourceIds) expect(ids).toContain(id);
    }
    expect(report.roadmap.at(-1)?.deliverable).toContain("CV");
  });
  it("rejects short input and unsupported evidence", () => {
    expect(inputSchema.safeParse({ ...sample, cvText: "Short" }).success).toBe(
      false,
    );
    expect(
      matchSchema.safeParse({ ...sample.matches[0], evidence: null }).success,
    ).toBe(false);
  });
});
