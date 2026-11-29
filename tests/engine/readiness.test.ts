import { describe, expect, it } from "vitest";
import type { Match, Requirement } from "../../src/lib/schemas";
import {
  computeReadiness,
  type GapEstimate,
} from "../../src/lib/engine/readiness";

function requirement(
  id: string,
  importance: Requirement["importance"] = "required",
  mandatory = false,
): Requirement {
  return {
    id,
    name: id,
    description: id,
    category: "technical skills",
    importance,
    mandatory,
  };
}
function match(requirementId: string, status: Match["status"]): Match {
  return {
    requirementId,
    status,
    source: "user-confirmed",
    evidence: null,
    evidenceRejected: false,
    explanation: "Confirmed",
    confidence: 1,
  };
}
const estimate = (
  requirementId: string,
  estimatedHours = 8,
  provableByProject = false,
): GapEstimate => ({ requirementId, estimatedHours, provableByProject });

describe("computeReadiness", () => {
  it("weights known groups and excludes unknown evidence", () => {
    const result = computeReadiness(
      [requirement("r"), requirement("u"), requirement("p", "preferred")],
      [match("r", "matched"), match("u", "unknown"), match("p", "weak")],
      [estimate("p")],
    );
    expect(result.readinessScore).toBe(85);
    expect(result.coverage).toEqual({ total: 3, unknown: 1 });
    expect(result.counts).toEqual({
      matched: 1,
      weak: 1,
      missing: 0,
      unknown: 1,
    });
  });
  it("uses the known group alone and handles all unknown", () => {
    const known = computeReadiness(
      [requirement("r"), requirement("p", "preferred")],
      [match("r", "unknown"), match("p", "matched")],
      [],
    );
    expect(known.requiredScore).toBeNull();
    expect(known.readinessScore).toBe(100);
    expect(known.recommendation.type).toBe("Apply While Learning");
    expect(known.recommendation.reasons.join(" ")).toContain(
      "Required requirements remain unknown",
    );
    expect(
      computeReadiness(
        [requirement("p", "preferred")],
        [match("p", "matched")],
        [],
      ).recommendation.type,
    ).toBe("Apply Now");
    const unknown = computeReadiness(
      [requirement("r")],
      [match("r", "unknown")],
      [],
    );
    expect(unknown.readinessScore).toBeNull();
    expect(unknown.recommendation.type).toBe("Apply While Learning");
    expect(unknown.recommendation.reasons[0]).toContain(
      "All requirements are unknown",
    );
  });
  it.each(["weak", "missing", "unknown"] as const)(
    "caps Apply Now for mandatory %s",
    (status) => {
      const requirements = Array.from({ length: 10 }, (_, i) =>
        requirement(String(i), "required", i === 0),
      );
      const result = computeReadiness(
        requirements,
        requirements.map((r, i) => match(r.id, i === 0 ? status : "matched")),
        [],
      );
      expect(result.recommendation.type).toBe("Apply While Learning");
      expect(result.mandatoryWarnings).toEqual([requirements[0]]);
      expect(result.gaps).toEqual([]);
    },
  );
  it("uses exact thresholds without rounding", () => {
    const requirements = Array.from({ length: 101 }, (_, i) =>
      requirement(String(i)),
    );
    const matches = requirements.map((r, i) =>
      match(r.id, i < 75 ? "matched" : "missing"),
    );
    const result = computeReadiness(
      requirements,
      matches,
      requirements.slice(75).map((r) => estimate(r.id)),
    );
    expect(result.readinessScore).toBeLessThan(75);
    expect(result.recommendation.type).toBe("Apply While Learning");
    expect(
      computeReadiness(
        [requirement("p", "preferred")],
        [match("p", "missing")],
        [estimate("p")],
      ).recommendation.type,
    ).toBe("Build Evidence First");
  });
  it("ranks gap effort boundaries and project boosts", () => {
    const requirements = [
      requirement("a"),
      requirement("b"),
      requirement("c"),
      requirement("d", "preferred"),
    ];
    const result = computeReadiness(
      requirements,
      requirements.map((r) => match(r.id, "missing")),
      [
        estimate("a", 8),
        estimate("b", 20, true),
        estimate("c", 21),
        estimate("d", 8),
      ],
    );
    expect(result.gaps.map((gap) => gap.requirementId)).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
    expect(result.gaps[1].priority).toBeCloseTo(1.8);
  });
  it("fills only three gaps with long estimates and limits results to five", () => {
    const requirements = Array.from({ length: 7 }, (_, i) =>
      requirement(String(i)),
    );
    const matches = requirements.map((r) => match(r.id, "missing"));
    const result = computeReadiness(
      requirements,
      matches,
      requirements.map((r, i) => estimate(r.id, i < 2 ? 24 : 25)),
    );
    expect(result.gaps).toHaveLength(3);
    expect(result.gaps.filter((gap) => gap.estimatedHours > 24)).toHaveLength(
      1,
    );
    expect(
      computeReadiness(
        requirements,
        matches,
        requirements.map((r) => estimate(r.id)),
      ).gaps,
    ).toHaveLength(5);
  });
  it("rejects empty, duplicate, incomplete, and invalid mappings", () => {
    expect(() => computeReadiness([], [], [])).toThrow();
    expect(() =>
      computeReadiness(
        [requirement("r"), requirement("r")],
        [match("r", "matched")],
        [],
      ),
    ).toThrow();
    expect(() => computeReadiness([requirement("r")], [], [])).toThrow();
    expect(() =>
      computeReadiness(
        [requirement("r")],
        [match("r", "matched"), match("r", "matched")],
        [],
      ),
    ).toThrow();
    expect(() =>
      computeReadiness([requirement("r")], [match("r", "missing")], []),
    ).toThrow();
    expect(() =>
      computeReadiness(
        [requirement("r")],
        [match("r", "matched")],
        [estimate("other")],
      ),
    ).toThrow();
    expect(() =>
      computeReadiness(
        [requirement("r")],
        [match("r", "missing")],
        [estimate("r", 0)],
      ),
    ).toThrow();
  });
});
