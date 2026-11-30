import { describe, expect, it } from "vitest";
import { prepareEvidence, skillIdentity } from "../../src/lib/profile/prepare";
const input = {
  reportId: "report-1",
  cvText: "Built React dashboards using API data.",
  jobTitle: "Developer",
  entries: [
    {
      skill: "React",
      category: "technical skills",
      status: "matched",
      source: "cv",
      evidence: "Built React dashboards",
    },
  ],
};
describe("profile evidence", () => {
  it("verifies snippets and persists only selected evidence", () => {
    const [entry] = prepareEvidence(input);
    expect(entry.evidence).toBe("Built React dashboards");
    expect(entry).not.toHaveProperty("cvText");
  });
  it("rejects fabricated CV evidence", () => {
    expect(() =>
      prepareEvidence({ ...input, cvText: "Different CV" }),
    ).toThrow();
  });
  it("deduplicates identical evidence while preserving revisions", () => {
    expect(prepareEvidence(input)[0].id).toBe(prepareEvidence(input)[0].id);
    expect(
      prepareEvidence({
        ...input,
        entries: [{ ...input.entries[0], status: "weak" }],
      })[0].id,
    ).not.toBe(prepareEvidence(input)[0].id);
  });
  it("keeps corrections self-reported without snippets", () => {
    const [entry] = prepareEvidence({
      ...input,
      entries: [{ ...input.entries[0], source: "user-confirmed" }],
    });
    expect(entry.source).toBe("user-confirmed");
    expect(entry.evidence).toBeNull();
  });
  it("preserves meaningful punctuation in skill identity", () => {
    expect(skillIdentity(" C++ ", "tools")).not.toBe(
      skillIdentity("C", "tools"),
    );
    expect(skillIdentity("React   Native", "tools")).toBe(
      skillIdentity("react native", "tools"),
    );
  });
});
