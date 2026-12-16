import { z } from "zod";
import { roadmapInputSchema, roadmapOutputSchema } from "../schemas/routes";
import catalog from "../../data/resources.json";

type Input = z.infer<typeof roadmapInputSchema>;
const templates = [
  {
    pattern: /\bgit\b|github/i,
    resource: "git",
    artifact:
      "collaboration repository with branches, a reviewed pull request, and a clear README",
  },
  {
    pattern: /javascript|\bjs\b/i,
    resource: "js",
    artifact:
      "interactive JavaScript demo with input validation and documented test cases",
  },
  {
    pattern: /accessibility|a11y/i,
    resource: "a11y",
    artifact:
      "accessibility review with keyboard checks, fixes, and before-and-after evidence",
  },
  {
    pattern: /\bhtml\b|\bcss\b|responsive/i,
    resource: "web",
    artifact: "responsive web page demonstrated at mobile and desktop widths",
  },
  {
    pattern: /react/i,
    resource: "react",
    artifact:
      "React application with reusable components, state handling, and a working demo",
  },
  {
    pattern: /python/i,
    resource: "python",
    artifact:
      "Python utility with automated tests, usage examples, and a README",
  },
  {
    pattern: /sql|data analysis|pandas|machine learning/i,
    resource: "data",
    artifact:
      "reproducible data notebook explaining inputs, methods, and findings",
  },
];

export function buildRoadmap(input: Input) {
  const { gaps, hoursPerDay } = roadmapInputSchema.parse(input);
  const ids = gaps.map((gap) => gap.requirementId);
  if (
    new Set(ids).size !== ids.length ||
    ids.some((id) => !/^[a-zA-Z0-9_-]{1,64}$/.test(id))
  )
    throw new Error("Invalid gap IDs.");
  const minutes = Math.floor(hoursPerDay * 60);
  if (minutes < 1) throw new Error("Choose at least one minute per day.");
  const roadmap = Array.from({ length: 14 }, (_, index) => {
    const day = index + 1;
    if (day === 14)
      return {
        day,
        title: "Update your CV",
        objective: "Describe the evidence you actually completed.",
        activity:
          "Review your completed artifacts. Add truthful CV bullets and working portfolio links. Leave unfinished work clearly identified.",
        deliverable: "Updated CV with completed portfolio evidence",
        durationMinutes: Math.min(minutes, 60),
        resourceIds: [],
        requirementIds: ids,
        completed: false,
      };
    const position = index % gaps.length;
    const gap = gaps[position];
    const occurrence = Math.floor(index / gaps.length);
    const totalOccurrences = Math.floor((12 - position) / gaps.length) + 1;
    const final = occurrence === totalOccurrences - 1;
    const template = templates.find((item) => item.pattern.test(gap.name));
    const artifact =
      template?.artifact ||
      `worked example demonstrating ${gap.name}, with a written explanation and evidence of results`;
    const resourceIds =
      template && catalog.some((item) => item.id === template.resource)
        ? [template.resource]
        : [];
    const action = occurrence === 0 ? "Learn and scope" : "Build and test";
    return {
      day,
      title: `${final ? "Publish evidence" : action}: ${gap.name}`,
      objective: `Develop demonstrable evidence for ${gap.name}.`,
      activity: final
        ? `Review and publish your ${artifact}. Include limitations and explain what you completed. If unfinished, record the next steps.`
        : occurrence === 0
          ? `Study an introductory resource for ${gap.name}. Define one small example and its acceptance checks. Start a ${artifact}.`
          : `Continue your ${artifact}. Practice one focused part of ${gap.name}, test its behavior, and document the result.`,
      deliverable: final
        ? artifact
        : `Progress notes and a tested increment for ${gap.name}`,
      durationMinutes: Math.min(minutes, 90),
      resourceIds,
      requirementIds: [gap.requirementId],
      completed: false,
      ...(resourceIds.length
        ? {}
        : { searchQuery: `${gap.name} beginner tutorial worked example` }),
    };
  });
  return roadmapOutputSchema.parse({ roadmap });
}
