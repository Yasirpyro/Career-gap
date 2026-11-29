import { savedReportSchema } from "../../src/lib/reports/storage";
import { extraction } from "./extraction";
import { cvText, matching } from "./matching";
import { roadmap } from "./roadmap";

export const savedReport = savedReportSchema.parse({
  id: "qa-saved-report",
  createdAt: "2026-11-29T10:00:00.000Z",
  cvText,
  jobDescription: "Frontend intern job requirements. ".repeat(10),
  hoursPerDay: 2,
  ...extraction,
  ...matching,
  corrections: {
    js: { ...matching.matches[0], status: "weak", source: "user-confirmed", evidence: null, explanation: "This is your assessment, not verified CV evidence." },
  },
  roadmap: roadmap.roadmap.map((task, index) => ({ ...task, completed: index === 0 })),
});
