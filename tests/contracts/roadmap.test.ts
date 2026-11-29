import { beforeEach, afterEach, expect, it, vi } from "vitest";
const upstream = vi.fn<typeof fetch>();
const gaps = [
  {
    requirementId: "git",
    name: "Git",
    priority: 3,
    estimatedHours: 6,
    provableByProject: true,
  },
];
function tasks() {
  return Array.from({ length: 14 }, (_, i) => ({
    day: i + 1,
    title: i === 13 ? "Update your CV" : "Practice Git",
    objective: "Demonstrate Git collaboration",
    durationMinutes: 60,
    resourceIds: ["git"],
    activity: "Record a change",
    deliverable: i === 13 ? "Updated CV" : "Repository with documented commits",
    completed: true,
    requirementIds: ["git"],
    taskKind: i === 13 ? "cv-update" : "portfolio",
  }));
}
beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("GEMINI_API_KEY", "test");
  vi.stubGlobal("fetch", upstream.mockReset());
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
async function run(rows = tasks(), hoursPerDay = 2) {
  upstream.mockResolvedValue(
    Response.json({
      candidates: [
        {
          finishReason: "STOP",
          content: { parts: [{ text: JSON.stringify({ roadmap: rows }) }] },
        },
      ],
    }),
  );
  const { POST } = await import("../../src/app/api/roadmap/route");
  return POST(
    new Request("http://localhost/api/roadmap", {
      method: "POST",
      body: JSON.stringify({ hoursPerDay, gaps }),
    }),
  );
}
it("returns a validated plan with server-owned completion state", async () => {
  const response = await run();
  expect(response.status).toBe(200);
  const b = await response.json();
  expect(b.roadmap).toHaveLength(14);
  expect(b.roadmap.every((t: { completed: boolean }) => !t.completed)).toBe(
    true,
  );
});
it("rejects a plan above the daily budget", async () => {
  const r = await run(tasks(), 0.5);
  expect(r.ok).toBe(false);
  expect(upstream).toHaveBeenCalledTimes(2);
});
it("rejects unrecognized resource IDs", async () => {
  const rows = tasks();
  rows[0].resourceIds = ["invented"];
  const r = await run(rows);
  expect(r.ok).toBe(false);
});
it("rejects missing portfolio gap coverage", async () => {
  const rows = tasks().map((t) => ({ ...t, requirementIds: [] }));
  expect((await run(rows)).ok).toBe(false);
});
it("requires day14 CV work", async () => {
  const rows = tasks();
  rows[13].taskKind = "learning";
  expect((await run(rows)).ok).toBe(false);
});
