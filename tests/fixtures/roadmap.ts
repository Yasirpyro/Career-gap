import { roadmapOutputSchema } from "../../src/lib/schemas/routes";

export const searchQuery = "Git branches & pull requests free practice";
export const roadmap = roadmapOutputSchema.parse({
  roadmap: Array.from({ length: 14 }, (_, index) => ({
    day: index + 1,
    title: index === 13 ? "Update your CV" : `Practice Git ${index + 1}`,
    objective: "Create visible evidence of Git collaboration.",
    durationMinutes: 60,
    resourceIds: index === 0 ? ["git"] : [],
    requirementIds: ["git"],
    ...(index === 1 ? { searchQuery } : {}),
    activity: "Practice branches and document your work in a repository.",
    deliverable: index === 13 ? "Updated CV with a portfolio repository link." : "A Git collaboration repository.",
    completed: false,
  })),
});
