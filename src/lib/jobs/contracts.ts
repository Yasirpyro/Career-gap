import { z } from "zod";

export const importJobInputSchema = z.object({ url: z.url().max(2048) });
export const importJobOutputSchema = z.object({
  jobDescription: z.string().trim().min(1).max(12000),
  sourceUrl: z.url(),
  jobTitle: z.string().nullable(),
  company: z.string().nullable(),
});
