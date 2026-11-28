import { extractOutputSchema } from "../../src/lib/schemas/routes";

export const extraction = extractOutputSchema.parse({
  jobTitle: "Frontend Intern",
  company: "QA Studio",
  requirements: [
    { id: "js", name: "JavaScript", description: "Build interactive web pages.", category: "technical skills", importance: "required", mandatory: false },
    { id: "degree", name: "Relevant degree", description: "A computing degree is required.", category: "education", importance: "required", mandatory: true },
    { id: "git", name: "Git", description: "Collaborate with version control.", category: "tools and technologies", importance: "preferred", mandatory: false },
  ],
});
