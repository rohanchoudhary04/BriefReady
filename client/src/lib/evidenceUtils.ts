export const NO_DIRECT_EVIDENCE_TEXT = 'No direct evidence found';

function stripWrappingQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('\u201c') && trimmed.endsWith('\u201d'))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

/**
 * Verifies that `candidateQuote` appears verbatim (or as a whitespace/case-exact
 * slice) inside `sourceText`. Never invents or paraphrases a quote.
 */
export function verifyExactSourceQuote(
  sourceText: string | undefined,
  candidateQuote?: string | null,
): string | undefined {
  if (!sourceText || !candidateQuote) return undefined;

  const trimmed = stripWrappingQuotes(candidateQuote);
  if (trimmed.length < 2) return undefined;

  if (sourceText.includes(candidateQuote)) {
    return candidateQuote;
  }
  if (sourceText.includes(trimmed)) {
    return trimmed;
  }

  const lowerSource = sourceText.toLowerCase();
  const lowerTarget = trimmed.toLowerCase();
  const ciIndex = lowerSource.indexOf(lowerTarget);
  if (ciIndex !== -1) {
    return sourceText.slice(ciIndex, ciIndex + trimmed.length);
  }

  const normalizedTarget = trimmed.replace(/\s+/g, ' ').toLowerCase();
  if (!normalizedTarget) return undefined;

  const normChars: string[] = [];
  const origIndices: number[] = [];
  let pendingSpace = false;

  for (let i = 0; i < sourceText.length; i += 1) {
    const ch = sourceText[i];
    if (/\s/.test(ch)) {
      if (normChars.length > 0) {
        pendingSpace = true;
      }
      continue;
    }
    if (pendingSpace) {
      normChars.push(' ');
      origIndices.push(i - 1);
      pendingSpace = false;
    }
    normChars.push(ch.toLowerCase());
    origIndices.push(i);
  }

  const normIdx = normChars.join('').indexOf(normalizedTarget);
  if (normIdx !== -1) {
    const startOrig = origIndices[normIdx];
    const endOrig = origIndices[normIdx + normalizedTarget.length - 1];
    if (startOrig !== undefined && endOrig !== undefined && endOrig >= startOrig) {
      return sourceText.slice(startOrig, endOrig + 1).trim();
    }
  }

  return undefined;
}

export interface EvidenceHighlightRange {
  sentenceStart: number;
  sentenceEnd: number;
  quoteStart: number;
  quoteEnd: number;
  exactQuote: string;
}

/**
 * Resolves the full sentence range containing a verified exact quote inside
 * `sourceText` so UI viewers can highlight the corresponding sentence cleanly.
 */
export function findSentenceRangeForQuote(
  sourceText: string | undefined,
  candidateQuote?: string | null,
): EvidenceHighlightRange | null {
  if (!sourceText) return null;
  const exactQuote = verifyExactSourceQuote(sourceText, candidateQuote);
  if (!exactQuote) return null;

  const quoteStart = sourceText.indexOf(exactQuote);
  if (quoteStart === -1) return null;
  const quoteEnd = quoteStart + exactQuote.length;

  let sentenceStart = 0;
  for (let i = quoteStart - 1; i >= 0; i -= 1) {
    const ch = sourceText[i];
    if (ch === '\n' || ch === '.' || ch === '!' || ch === '?') {
      sentenceStart = i + 1;
      break;
    }
  }
  while (sentenceStart < quoteStart && /\s/.test(sourceText[sentenceStart] ?? '')) {
    sentenceStart += 1;
  }

  let sentenceEnd = sourceText.length;
  for (let i = quoteEnd; i < sourceText.length; i += 1) {
    const ch = sourceText[i];
    if (ch === '\n') {
      sentenceEnd = i;
      break;
    }
    if (ch === '.' || ch === '!' || ch === '?') {
      sentenceEnd = i + 1;
      break;
    }
  }

  return {
    sentenceStart,
    sentenceEnd,
    quoteStart,
    quoteEnd,
    exactQuote,
  };
}
