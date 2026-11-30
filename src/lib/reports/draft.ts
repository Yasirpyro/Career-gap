import { z } from "zod";
import { extractOutputSchema } from "../schemas/routes";
import { savedReportSchema } from "./storage";

export const DRAFT_KEY = "careergap.analysis-draft.v1";
export const draftSchema = z.object({
  cvText: z.string().max(12000),
  jobDescription: z.string().max(12000),
  hoursPerDay: z.number().int().min(1).max(4),
  extraction: extractOutputSchema.nullable(),
  report: savedReportSchema.nullable(),
});
export type AnalysisDraft = z.infer<typeof draftSchema>;
export function readDraft(): AnalysisDraft | null {
  const value = localStorage.getItem(DRAFT_KEY);
  return value ? draftSchema.parse(JSON.parse(value)) : null;
}
export function writeDraft(draft: AnalysisDraft) {
  const valid = draftSchema.parse(draft);
  if (!valid.cvText && !valid.jobDescription && !valid.extraction) {
    localStorage.removeItem(DRAFT_KEY);
  } else localStorage.setItem(DRAFT_KEY, JSON.stringify(valid));
}
