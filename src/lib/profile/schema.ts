import { z } from "zod";

const text = z.string().trim().min(1);
export const evidenceInputSchema = z.object({
  skill: text.max(160),
  category: text.max(80),
  status: z.enum(["matched", "weak", "missing", "unknown"]),
  source: z.enum(["cv", "user-confirmed"]),
  evidence: text.max(4000).nullable(),
});
export const evidenceImportSchema = z.object({
  reportId: text.max(160),
  cvText: text.max(12000),
  jobTitle: text.max(300),
  entries: z.array(evidenceInputSchema).min(1).max(100),
});
export const evidenceEntrySchema = evidenceInputSchema.extend({
  id: text,
  skillId: text,
  reportId: text,
  jobTitle: text,
  createdAt: z.iso.datetime(),
});
export const projectInputSchema = z.object({
  id: z
    .string()
    .regex(/^[a-zA-Z0-9-]{1,100}$/)
    .optional(),
  title: text.max(160),
  description: text.max(4000),
  url: z.union([
    z.literal(""),
    z.url().refine((value) => new URL(value).protocol === "https:"),
  ]),
  skills: z.array(text.max(160)).min(1).max(20),
});
export const projectSchema = projectInputSchema.extend({
  id: text,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type EvidenceEntry = z.infer<typeof evidenceEntrySchema>;
export type Project = z.infer<typeof projectSchema>;
export const profileSchema = z.object({
  evidence: z.array(evidenceEntrySchema),
  projects: z.array(projectSchema),
});
