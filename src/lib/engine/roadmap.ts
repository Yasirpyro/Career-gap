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

type Stage = {
  label: string;
  objective: (skill: string) => string;
  activity: (skill: string, artifact: string) => string;
  deliverable: (skill: string, artifact: string) => string;
  minutes: number;
};

const STAGES: Stage[] = [
  {
    label: "Core concepts",
    objective: (skill) => `Understand the fundamentals and common patterns of ${skill}.`,
    activity: (skill) => `Study an introductory guide for ${skill}. Summarize key concepts, terminology, and where it is applied in real roles.`,
    deliverable: (skill) => `One-page study notes covering core concepts of ${skill}`,
    minutes: 90,
  },
  {
    label: "Scope your project",
    objective: (skill) => `Define a focused, achievable project to prove ${skill}.`,
    activity: (skill, artifact) => `Choose concrete goals, constraints, and acceptance checks for a ${artifact} demonstrating ${skill}.`,
    deliverable: (skill) => `Written project scope with milestones for ${skill}`,
    minutes: 90,
  },
  {
    label: "Set up workspace",
    objective: (skill) => `Prepare your repository and tooling to practice ${skill}.`,
    activity: (skill, artifact) => `Initialize a repository, folder structure, and basic configuration for your ${artifact}.`,
    deliverable: (skill) => `Repository skeleton ready to build your ${skill} artifact`,
    minutes: 75,
  },
  {
    label: "Build a first slice",
    objective: (skill) => `Create the smallest working example using ${skill}.`,
    activity: (skill, artifact) => `Implement one end-to-end starter flow inside your ${artifact} and verify it runs locally.`,
    deliverable: (skill) => `Working starter slice demonstrating ${skill}`,
    minutes: 90,
  },
  {
    label: "Implement core logic",
    objective: (skill) => `Build the primary functionality that proves ${skill}.`,
    activity: (skill, artifact) => `Complete the main features of your ${artifact} and commit each working step with a clear message.`,
    deliverable: (skill) => `Core feature implementation for ${skill}`,
    minutes: 120,
  },
  {
    label: "Handle edge cases",
    objective: (skill) => `Strengthen your ${skill} work against invalid inputs and edge cases.`,
    activity: (skill, artifact) => `Identify likely failure points in your ${artifact}, add defensive checks, and record how each case behaves.`,
    deliverable: (skill) => `Edge-case checklist and fixes for your ${skill} example`,
    minutes: 90,
  },
  {
    label: "Add user interface",
    objective: (skill) => `Make your ${skill} artifact easy to inspect and demonstrate.`,
    activity: (skill, artifact) => `Add a clean CLI, notebook walkthrough, or UI layer so reviewers can exercise your ${artifact} quickly.`,
    deliverable: (skill) => `Interactive demo or walkthrough for ${skill}`,
    minutes: 120,
  },
  {
    label: "Debug and polish",
    objective: (skill) => `Resolve rough edges independently while applying ${skill}.`,
    activity: (skill, artifact) => `Run through every user flow in your ${artifact}, fix bugs you uncover, and note the root causes.`,
    deliverable: (skill) => `Troubleshooting log and polished ${skill} build`,
    minutes: 90,
  },
  {
    label: "Refactor for clarity",
    objective: (skill) => `Improve structure and maintainability of your ${skill} work.`,
    activity: (skill, artifact) => `Review your ${artifact} for duplication, unclear naming, and overly complex sections, then simplify them.`,
    deliverable: (skill) => `Refactored ${skill} artifact with summary of changes`,
    minutes: 90,
  },
  {
    label: "Write automated tests",
    objective: (skill) => `Verify reliability of your ${skill} implementation with tests.`,
    activity: (skill, artifact) => `Add focused checks covering the main path and edge cases in your ${artifact}, then capture the passing output.`,
    deliverable: (skill) => `Test suite verifying your ${skill} deliverable`,
    minutes: 90,
  },
  {
    label: "Document your work",
    objective: (skill) => `Explain your ${skill} decisions clearly for reviewers.`,
    activity: (skill, artifact) => `Write a concise README for your ${artifact} covering setup, design choices, trade-offs, and limitations.`,
    deliverable: (skill) => `README and usage guide for your ${skill} project`,
    minutes: 75,
  },
  {
    label: "Review and reflect",
    objective: (skill) => `Evaluate what your ${skill} artifact actually proves.`,
    activity: (skill, artifact) => `Audit your ${artifact} against the original job requirement. Note strengths, gaps left open, and next improvements.`,
    deliverable: (skill) => `Self-assessment notes on your ${skill} progress`,
    minutes: 60,
  },
  {
    label: "Publish evidence",
    objective: (skill) => `Share verifiable evidence of ${skill} in your portfolio.`,
    activity: (skill, artifact) => `Review and publish your ${artifact}. Include limitations and explain what you completed. If unfinished, record the next steps.`,
    deliverable: (_skill, artifact) => artifact,
    minutes: 90,
  },
];

function pickStages(count: number): Stage[] {
  if (count <= 1) return [STAGES[STAGES.length - 1]];
  if (count >= STAGES.length) return STAGES.slice(0, count);
  return Array.from({ length: count }, (_, index) => {
    const stageIndex = Math.round((index * (STAGES.length - 1)) / (count - 1));
    return STAGES[stageIndex];
  });
}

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

  const baseDays = Math.floor(13 / gaps.length);
  const extraDays = 13 % gaps.length;
  const plan: {
    gap: Input["gaps"][number];
    stage: Stage;
  }[] = [];
  gaps.forEach((gap, index) => {
    const blockDays = baseDays + (index < extraDays ? 1 : 0);
    for (const stage of pickStages(blockDays)) {
      plan.push({ gap, stage });
    }
  });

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
    const { gap, stage } = plan[index];
    const template = templates.find((item) => item.pattern.test(gap.name));
    const artifact =
      template?.artifact ||
      `worked example demonstrating ${gap.name}, with a written explanation and evidence of results`;
    const resourceIds =
      template && catalog.some((item) => item.id === template.resource)
        ? [template.resource]
        : [];
    return {
      day,
      title: `${stage.label}: ${gap.name}`,
      objective: stage.objective(gap.name),
      activity: stage.activity(gap.name, artifact),
      deliverable: stage.deliverable(gap.name, artifact),
      durationMinutes: Math.min(minutes, stage.minutes),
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
