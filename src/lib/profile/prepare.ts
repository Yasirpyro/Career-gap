import { createHash } from "node:crypto";
import { verifyEvidence } from "../engine/evidence";
import { evidenceImportSchema, type EvidenceEntry } from "./schema";

export function skillIdentity(name: string, category: string) {
  return createHash("sha256")
    .update(
      JSON.stringify([
        category.trim().toLowerCase(),
        name.trim().toLowerCase().replace(/\s+/g, " "),
      ]),
    )
    .digest("hex");
}
export function prepareEvidence(
  input: unknown,
  now = new Date().toISOString(),
): EvidenceEntry[] {
  const data = evidenceImportSchema.parse(input);
  return data.entries.map((entry) => {
    const evidence =
      entry.source === "cv"
        ? verifyEvidence(data.cvText, entry.evidence)
        : null;
    if (
      entry.source === "cv" &&
      (!evidence || !["matched", "weak"].includes(entry.status))
    ) {
      throw new Error("Selected evidence was not found in the CV.");
    }
    const skillId = skillIdentity(entry.skill, entry.category);
    const id = createHash("sha256")
      .update(
        JSON.stringify([
          data.reportId,
          skillId,
          entry.status,
          entry.source,
          evidence,
        ]),
      )
      .digest("hex");
    return {
      ...entry,
      evidence,
      id,
      skillId,
      reportId: data.reportId,
      jobTitle: data.jobTitle,
      createdAt: now,
    };
  });
}
