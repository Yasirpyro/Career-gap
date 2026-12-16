import { z } from "zod";

export const MAX_JOB_URL_LENGTH = 2_048;
export const importJobInputSchema = z.object({ url: z.url().max(MAX_JOB_URL_LENGTH) });
export const importJobOutputSchema = z.object({
  jobDescription: z.string().trim().min(1).max(12000),
  sourceUrl: z.url(),
  jobTitle: z.string().nullable(),
  company: z.string().nullable(),
});
