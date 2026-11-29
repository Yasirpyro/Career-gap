import { matchOutputSchema } from "../../src/lib/schemas/routes";

export const cvText = "Built interactive JavaScript web pages. ".repeat(8);
export const matching = matchOutputSchema.parse({
  matches: [
    { requirementId: "js", status: "matched", source: "cv", evidence: "Built interactive JavaScript web pages.", evidenceRejected: false, explanation: "The CV describes practical JavaScript work.", confidence: 0.9 },
    { requirementId: "degree", status: "unknown", source: "cv", evidence: null, evidenceRejected: true, explanation: "The degree evidence could not be verified.", confidence: 0.2 },
    { requirementId: "git", status: "missing", source: "cv", evidence: null, evidenceRejected: false, explanation: "The CV contains no Git evidence.", confidence: 0.9 },
  ],
  effortEstimates: [
    { requirementId: "js", estimatedHours: 4, provableByProject: true },
    { requirementId: "git", estimatedHours: 6, provableByProject: true },
  ],
});
