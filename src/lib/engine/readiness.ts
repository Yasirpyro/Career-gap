import { z } from "zod";
import {
  gapSchema,
  matchSchema,
  requirementSchema,
  type Analysis,
  type Gap,
  type Match,
  type Requirement,
} from "../schemas";
import { scoringConfig as config } from "./config";

export type GapEstimate = Pick<
  Gap,
  "requirementId" | "estimatedHours" | "provableByProject"
>;
export type ReadinessResult = Pick<
  Analysis,
  | "requiredScore"
  | "preferredScore"
  | "readinessScore"
  | "coverage"
  | "gaps"
  | "recommendation"
> & {
  counts: Record<Match["status"], number>;
  mandatoryWarnings: Requirement[];
};

const estimatesSchema = z.array(gapSchema.omit({ priority: true }));

function mapping<T extends { requirementId: string }>(
  items: T[],
  ids: Set<string>,
  label: string,
  complete = true,
): Map<string, T> {
  const result = new Map<string, T>();
  for (const item of items) {
    if (!ids.has(item.requirementId) || result.has(item.requirementId)) {
      throw new Error(
        `${label} must contain unique, recognized requirement IDs.`,
      );
    }
    result.set(item.requirementId, item);
  }
  if (complete && result.size !== ids.size)
    throw new Error(`${label} must cover every requirement.`);
  return result;
}

export function computeReadiness(
  requirements: Requirement[],
  matches: Match[],
  estimates: GapEstimate[],
): ReadinessResult {
  const validatedRequirements = z
    .array(requirementSchema)
    .min(1)
    .parse(requirements);
  const ids = new Set(
    validatedRequirements.map((requirement) => requirement.id),
  );
  if (ids.size !== requirements.length)
    throw new Error("Requirement IDs must be unique.");
  const matchMap = mapping(z.array(matchSchema).parse(matches), ids, "Matches");
  const estimateMap = mapping(
    estimatesSchema.parse(estimates),
    ids,
    "Estimates",
    false,
  );
  const counts: ReadinessResult["counts"] = {
    matched: 0,
    weak: 0,
    missing: 0,
    unknown: 0,
  };
  const groups = {
    required: { credit: 0, known: 0 },
    preferred: { credit: 0, known: 0 },
  };
  const mandatoryWarnings: Requirement[] = [];
  const candidates: Gap[] = [];

  for (const requirement of validatedRequirements) {
    const match = matchMap.get(requirement.id)!;

    counts[match.status] += 1;
    const credit = config.credit[match.status];
    if (credit !== null) {
      groups[requirement.importance].credit += credit;
      groups[requirement.importance].known += 1;
    }
    if (requirement.mandatory && match.status !== "matched")
      mandatoryWarnings.push(requirement);
    if (
      requirement.mandatory ||
      (match.status !== "weak" && match.status !== "missing")
    )
      continue;
    const estimate = estimateMap.get(requirement.id);
    if (!estimate)
      throw new Error(`Missing estimate for gap ${requirement.id}.`);
    const effortBand =
      estimate.estimatedHours <= config.effortBands[0]
        ? 1
        : estimate.estimatedHours <= config.effortBands[1]
          ? 2
          : 3;
    candidates.push({
      ...estimate,
      priority:
        (config.gapImportance[requirement.importance] *
          (match.status === "missing" ? 1 : 0.5) *
          (estimate.provableByProject ? config.projectBoost : 1)) /
        effortBand,
    });
  }
  const requiredScore = groups.required.known
    ? (groups.required.credit / groups.required.known) * 100
    : null;
  const preferredScore = groups.preferred.known
    ? (groups.preferred.credit / groups.preferred.known) * 100
    : null;
  const readinessScore =
    requiredScore === null
      ? preferredScore
      : preferredScore === null
        ? requiredScore
        : requiredScore * config.weights.required +
          preferredScore * config.weights.preferred;
  candidates.sort(
    (a, b) =>
      b.priority - a.priority || a.requirementId.localeCompare(b.requirementId),
  );
  const shortGaps = candidates.filter(
    (gap) => gap.estimatedHours <= config.longGapHours,
  );
  const selected = new Set(shortGaps.map((gap) => gap.requirementId));
  if (shortGaps.length < 3) {
    for (const gap of candidates) {
      if (shortGaps.length >= 3) break;
      if (!selected.has(gap.requirementId)) {
        shortGaps.push(gap);
        selected.add(gap.requirementId);
      }
    }
  }
  shortGaps.sort(
    (a, b) =>
      b.priority - a.priority || a.requirementId.localeCompare(b.requirementId),
  );
  const recommendation: Analysis["recommendation"] = {
    type: "Apply While Learning",
    reasons: [],
  };
  const requiredThresholdScore = requirements.some(
    (requirement) => requirement.importance === "required",
  )
    ? requiredScore
    : readinessScore;
  if (readinessScore === null) {
    recommendation.reasons.push(
      "All requirements are unknown. Confirm evidence before interpreting readiness.",
    );
  } else if (
    readinessScore < config.buildEvidenceFirst.overall ||
    (requiredThresholdScore !== null &&
      requiredThresholdScore < config.buildEvidenceFirst.required)
  ) {
    recommendation.type = "Build Evidence First";
    recommendation.reasons.push(
      "Current evidence falls below the readiness thresholds. Build proof while continuing to consider applications.",
    );
  } else if (
    readinessScore >= config.applyNow.overall &&
    requiredThresholdScore !== null &&
    requiredThresholdScore >= config.applyNow.required &&
    mandatoryWarnings.length === 0
  ) {
    recommendation.type = "Apply Now";
    recommendation.reasons.push(
      "Your evidence meets the overall and required readiness thresholds.",
    );
  } else {
    recommendation.reasons.push(
      "Keep applying while strengthening evidence for the remaining requirements.",
    );
  }
  if (readinessScore !== null && requiredThresholdScore === null)
    recommendation.reasons.push(
      "Required requirements remain unknown. Confirm their evidence before using Apply Now.",
    );
  if (mandatoryWarnings.length)
    recommendation.reasons.push(
      `Confirm these eligibility requirements: ${mandatoryWarnings.map((requirement) => requirement.name).join(", ")}.`,
    );
  if (counts.unknown)
    recommendation.reasons.push(
      `${counts.unknown} unknown requirements are excluded from the score.`,
    );
  return {
    requiredScore,
    preferredScore,
    readinessScore,
    coverage: { total: requirements.length, unknown: counts.unknown },
    counts,
    mandatoryWarnings,
    gaps: shortGaps.slice(0, config.maxGaps),
    recommendation,
  };
}
