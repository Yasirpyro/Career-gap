import { z } from "zod";
import {
  gapSchema,
  inputSchema,
  matchSchema,
  requirementSchema,
  roadmapTaskSchema,
} from "./index";

const requirements = z.array(requirementSchema).min(1);
export const extractInputSchema = inputSchema.pick({ jobDescription: true });
export const extractOutputSchema = z.object({
  jobTitle: z.string().nullable(),
  company: z.string().nullable(),
  requirements,
});
export const matchInputSchema = inputSchema
  .pick({ cvText: true })
  .extend({
    requirements,
    consentToAiProcessing: z.literal(true),
  });
export const matchOutputSchema = z.object({
  matches: z.array(matchSchema).min(1),
  effortEstimates: z.array(
    gapSchema.pick({
      requirementId: true,
      estimatedHours: true,
      provableByProject: true,
    }),
  ),
});
export const roadmapInputSchema = inputSchema
  .pick({ hoursPerDay: true })
  .extend({
    gaps: z
      .array(gapSchema.extend({ name: z.string().min(1) }))
      .min(1)
      .max(5),
  });
export const roadmapOutputSchema = z.object({
  roadmap: z.array(roadmapTaskSchema).min(14),
});
export const routeErrorSchema = z.object({
  code: z.enum([
    "INVALID_INPUT",
    "NO_REQUIREMENTS",
    "RATE_LIMITED",
    "TIMEOUT",
    "INVALID_OUTPUT",
    "SERVICE_UNAVAILABLE",
  ]),
  message: z.string().min(1),
});
