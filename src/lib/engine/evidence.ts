// Track source offsets so the UI can quote the original CV after normalization.
function indexText(text: string) {
  let normalized = "";
  const offsets: number[] = [];
  let index = 0;
  let spaceAt = -1;
  for (const character of text) {
    const start = index;
    index += character.length;
    if (/\p{P}/u.test(character)) continue;
    if (/\s/u.test(character)) {
      if (normalized && spaceAt === -1) spaceAt = start;
      continue;
    }
    if (spaceAt >= 0) {
      normalized += " ";
      offsets.push(spaceAt);
      spaceAt = -1;
    }
    const lower = character.toLowerCase();
    normalized += lower;
    for (let i = 0; i < lower.length; i++) offsets.push(start);
  }
  return { normalized, offsets };
}

export function verifyEvidence(
  cvText: string,
  proposedSnippet: string | null,
): string | null {
  if (!proposedSnippet) return null;
  const quote = proposedSnippet.trim();
  const needle = indexText(quote).normalized;
  if (!needle) return null;
  if (cvText.includes(quote)) return quote;
  const { normalized, offsets } = indexText(cvText);
  const match = normalized.indexOf(needle);
  if (match === -1) return null;
  const last = offsets[match + needle.length - 1];
  const end = last + (cvText.codePointAt(last)! > 0xffff ? 2 : 1);
  return cvText.slice(offsets[match], end);
}
