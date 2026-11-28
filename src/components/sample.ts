import rawAnalysis from "@/data/sample-analysis.json";
import rawResources from "@/data/resources.json";
import { analysisSchema, resourceSchema } from "@/lib/schemas";
import { z } from "zod";

export const sample = analysisSchema.parse(rawAnalysis);
export const resources = z.array(resourceSchema).parse(rawResources);
