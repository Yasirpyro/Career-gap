export const scoringConfig = {
  credit: { matched: 1, weak: 0.5, missing: 0, unknown: null },
  weights: { required: 0.7, preferred: 0.3 },
  applyNow: { overall: 75, required: 70 },
  buildEvidenceFirst: { overall: 45, required: 40 },
  gapImportance: { required: 3, preferred: 1 },
  projectBoost: 1.2,
  effortBands: [8, 20],
  maxGaps: 5,
  longGapHours: 24,
} as const;
