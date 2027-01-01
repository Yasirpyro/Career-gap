import { beforeEach, afterEach, expect, it, vi } from "vitest";
import sample from "../../src/data/sample-analysis.json";
const upstream = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("GEMINI_API_KEY", "test");
  vi.stubGlobal("fetch", upstream.mockReset());
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
async function run(invented = false) {
  const rows = sample.matches.map((row) => ({
    requirementId: row.requirementId,
    status: row.status,
    explanation: row.explanation,
    confidence: row.confidence,
    evidence:
      invented && row.status === "matched"
        ? "Invented experience in robotics"
        : row.evidence,
  }));
  upstream.mockResolvedValue(
    Response.json({
      candidates: [
        {
          finishReason: "STOP",
          content: {
            parts: [
              {
                text: JSON.stringify({
                  matches: rows,
                  effortEstimates: sample.requirements.map((r) => ({
                    requirementId: r.id,
                    estimatedHours: 4,
                    provableByProject: !r.mandatory,
                  })),
                }),
              },
            ],
          },
        },
      ],
    }),
  );
  const { POST } = await import("../../src/app/api/match/route");
  return POST(
    new Request("http://localhost/api/match", {
      method: "POST",
      body: JSON.stringify({
        cvText: sample.cvText,
        requirements: sample.requirements,
        consentToAiProcessing: true,
      }),
    }),
  );
}
it("verifies evidence and constructs trusted metadata", async () => {
  const response = await run();
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.matches).toHaveLength(sample.requirements.length);
  for (const row of body.matches) {
    expect(row.source).toBe("cv");
    if (row.evidence) expect(sample.cvText).toContain(row.evidence);
  }
});
it("downgrades invented quotations to unknown", async () => {
  const response = await run(true);
  expect(response.status).toBe(200);
  const body = await response.json();
  for (const row of body.matches.filter(
    (r: { evidenceRejected: boolean }) => r.evidenceRejected,
  )) {
    expect(row.status).toBe("unknown");
    expect(row.evidence).toBeNull();
  }
  expect(
    body.matches.filter(
      (r: { evidenceRejected: boolean }) => r.evidenceRejected,
    ).length,
  ).toBeGreaterThan(0);
});
