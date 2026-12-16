import { expect, it, vi, afterEach } from "vitest";
import { buildRoadmap } from "../../src/lib/engine/roadmap";
const gap = (index: number) => ({
  requirementId: `gap-${index}`,
  name: index ? "Unfamiliar skill" : "JavaScript",
  priority: 3,
  estimatedHours: 6,
  provableByProject: true,
});
afterEach(() => vi.unstubAllGlobals());
it("builds deterministic budgeted plans covering one through five gaps", () => {
  for (let count = 1; count <= 5; count++) {
    for (const hoursPerDay of [1 / 60, 1, 2, 4]) {
      const input = {
        gaps: Array.from({ length: count }, (_, index) => gap(index)),
        hoursPerDay,
      };
      const result = buildRoadmap(input);
      expect(result).toEqual(buildRoadmap(input));
      expect(result.roadmap).toHaveLength(14);
      expect(
        result.roadmap.every(
          (task) => task.durationMinutes <= hoursPerDay * 60 && !task.completed,
        ),
      ).toBe(true);
      for (const item of input.gaps)
        expect(
          result.roadmap.some(
            (task) =>
              task.title.startsWith("Publish evidence") &&
              task.requirementIds.includes(item.requirementId),
          ),
        ).toBe(true);
      expect(result.roadmap[13].title).toBe("Update your CV");
    }
  }
});
it("selects known resources and supplies a search query for unfamiliar skills", () => {
  const { roadmap } = buildRoadmap({ gaps: [gap(0), gap(1)], hoursPerDay: 2 });
  expect(roadmap[0].resourceIds).toContain("js");
  expect(roadmap[1].searchQuery).toContain("Unfamiliar skill");
});
it("rejects duplicate and invalid IDs", () => {
  expect(() =>
    buildRoadmap({ gaps: [gap(0), gap(0)], hoursPerDay: 2 }),
  ).toThrow();
  expect(() =>
    buildRoadmap({
      gaps: [{ ...gap(0), requirementId: "../bad" }],
      hoursPerDay: 2,
    }),
  ).toThrow();
});
