import { beforeEach, afterEach, expect, it, vi } from "vitest";
const gaps = [
  {
    requirementId: "git",
    name: "Git",
    priority: 3,
    estimatedHours: 6,
    provableByProject: true,
  },
];
const upstream = vi.fn();
beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("fetch", upstream.mockReset());
});
afterEach(() => vi.unstubAllGlobals());
async function request(body: unknown) {
  const { POST } = await import("../../src/app/api/roadmap/route");
  return POST(
    new Request("http://localhost/api/roadmap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}
it("returns fourteen validated days without an AI request", async () => {
  const response = await request({ gaps, hoursPerDay: 2 });
  expect(response.status).toBe(200);
  const output = await response.json();
  expect(output.roadmap).toHaveLength(14);
  expect(output.roadmap[13].title).toBe("Update your CV");
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(upstream).not.toHaveBeenCalled();
});
it.each([
  { gaps: [], hoursPerDay: 2 },
  { gaps, hoursPerDay: 0 },
  { gaps: [gaps[0], gaps[0]], hoursPerDay: 2 },
  { gaps, hoursPerDay: 0.001 },
])("rejects invalid inputs", async (body) => {
  expect((await request(body)).status).toBe(400);
  expect(upstream).not.toHaveBeenCalled();
});
