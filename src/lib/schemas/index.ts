import { z } from "zod";

const text = z.string().trim().min(1);
const inputText = z.string().trim().min(200).max(12000);
const score = z.number().min(0).max(100);
export const inputSchema = z.object({
  cvText: inputText,
  jobDescription: z.string().trim().min(1).max(12000),
  hoursPerDay: z.number().positive().max(24).default(2),
});
export const requirementSchema = z.object({
  id: text,
  name: text,
  description: text,
  category: z.enum([
    "technical skills",
    "tools and technologies",
    "education",
    "experience",
    "soft skills",
    "certifications",
    "other",
  ]),
  importance: z.enum(["required", "preferred"]),
  mandatory: z.boolean(),
});
export const matchSchema = z
  .object({
    requirementId: text,
    status: z.enum(["matched", "weak", "missing", "unknown"]),
    source: z.enum(["cv", "user-confirmed"]),
    evidence: text.nullable(),
    evidenceRejected: z.boolean(),
    explanation: text,
    confidence: z.number().min(0).max(1),
  })
  .refine(
    (m) =>
      (m.evidence !== null) ===
      (m.source === "cv" && ["matched", "weak"].includes(m.status)),
    { message: "CV matches and weak matches require evidence." },
  );
export const gapSchema = z.object({
  requirementId: text,
  priority: z.number().nonnegative(),
  estimatedHours: z.number().positive(),
  provableByProject: z.boolean(),
});
export const resourceSchema = z.object({
  id: text,
  title: text,
  url: z.url(),
  skillTags: z.array(text),
  level: text,
});
export const roadmapTaskSchema = z.object({
  day: z.number().int().min(1).max(14),
  title: text,
  objective: text,
  durationMinutes: z.number().int().positive(),
  resourceIds: z.array(text),
  activity: text,
  deliverable: text,
  completed: z.boolean(),
  requirementIds: z.array(text).default([]),
  searchQuery: text.optional(),
});
export const analysisSchema = inputSchema.extend({
  id: text,
  createdAt: z.iso.datetime(),
  jobTitle: text,
  company: text,
  requirements: z.array(requirementSchema).min(1),
  matches: z.array(matchSchema),
  requiredScore: score.nullable(),
  preferredScore: score.nullable(),
  readinessScore: score.nullable(),
  coverage: z.object({
    total: z.number().int().positive(),
    unknown: z.number().int().nonnegative(),
  }),
  recommendation: z.object({
    type: z.enum(["Apply Now", "Apply While Learning", "Build Evidence First"]),
    reasons: z.array(text).min(1),
  }),
  gaps: z.array(gapSchema).max(5),
  roadmap: z.array(roadmapTaskSchema),
});
export type Analysis = z.infer<typeof analysisSchema>;
export type Requirement = z.infer<typeof requirementSchema>;
export type Match = z.infer<typeof matchSchema>;
export type Gap = z.infer<typeof gapSchema>;
export type RoadmapTask = z.infer<typeof roadmapTaskSchema>;
