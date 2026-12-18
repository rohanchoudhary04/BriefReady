import type { z } from 'zod';
import type {
  AnalyzeRequestInput,
  GenerateBriefRequestInput,
  geminiAnalysisOutputSchema,
  geminiBriefOutputSchema,
  geminiExtractMessageOutputSchema,
} from '../schemas/ai.schemas.js';

type GeminiExtractOutput = z.infer<typeof geminiExtractMessageOutputSchema>;
type GeminiAnalysisOutput = z.infer<typeof geminiAnalysisOutputSchema>;
type GeminiBriefOutput = z.infer<typeof geminiBriefOutputSchema>;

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
 * Finds the exact verbatim slice inside `sourceText` matching `candidateQuote`
 * without inventing or paraphrasing text. Returns `undefined` when no contiguous
 * match exists in `sourceText`.
 */
export function verifyExactSourceQuote(
  sourceText: string,
  candidateQuote?: string | null,
): string | undefined {
  if (!sourceText || !candidateQuote) return undefined;

  const trimmed = stripWrappingQuotes(candidateQuote);
  if (trimmed.length < 2) return undefined;

  // 1. Exact case-sensitive match
  if (sourceText.includes(candidateQuote)) {
    return candidateQuote;
  }
  if (sourceText.includes(trimmed)) {
    return trimmed;
  }

  // 2. Case-insensitive contiguous slice -> return original casing from sourceText
  const lowerSource = sourceText.toLowerCase();
  const lowerTarget = trimmed.toLowerCase();
  const ciIndex = lowerSource.indexOf(lowerTarget);
  if (ciIndex !== -1) {
    return sourceText.slice(ciIndex, ciIndex + trimmed.length);
  }

  // 3. Whitespace-normalized contiguous slice -> map back to original indices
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

  const normalizedSource = normChars.join('');
  const normIdx = normalizedSource.indexOf(normalizedTarget);
  if (normIdx !== -1) {
    const startOrig = origIndices[normIdx];
    const endOrig = origIndices[normIdx + normalizedTarget.length - 1];
    if (startOrig !== undefined && endOrig !== undefined && endOrig >= startOrig) {
      return sourceText.slice(startOrig, endOrig + 1).trim();
    }
  }

  return undefined;
}

function sanitizeExtractedField<
  T extends { status: string; sourceQuote?: string },
>(field: T, rawMessage: string): T {
  if (field.status === 'missing') {
    return { ...field, sourceQuote: undefined };
  }
  return {
    ...field,
    sourceQuote: verifyExactSourceQuote(rawMessage, field.sourceQuote),
  };
}

/**
 * Verifies every extracted Confirmed, Inferred, and Unclear field/requirement
 * holds only an exact verbatim substring from `rawMessage` (or `undefined`).
 */
export function enforceExtractionEvidence(
  extraction: GeminiExtractOutput,
  rawMessage: string,
): GeminiExtractOutput {
  return {
    overview: {
      projectName: sanitizeExtractedField(
        extraction.overview.projectName,
        rawMessage,
      ),
      projectCategory: sanitizeExtractedField(
        extraction.overview.projectCategory,
        rawMessage,
      ),
      projectDescription: sanitizeExtractedField(
        extraction.overview.projectDescription,
        rawMessage,
      ),
    },
    objectives: sanitizeExtractedField(extraction.objectives, rawMessage),
    targetAudience: sanitizeExtractedField(
      extraction.targetAudience,
      rawMessage,
    ),
    featuresAndRequirements: extraction.featuresAndRequirements.map((item) =>
      sanitizeExtractedField(item, rawMessage),
    ),
    timelineAndBudget: {
      timeline: sanitizeExtractedField(
        extraction.timelineAndBudget.timeline,
        rawMessage,
      ),
      budget: sanitizeExtractedField(
        extraction.timelineAndBudget.budget,
        rawMessage,
      ),
    },
    technicalPreferences: {
      technologies: sanitizeExtractedField(
        extraction.technicalPreferences.technologies,
        rawMessage,
      ),
      integrations: sanitizeExtractedField(
        extraction.technicalPreferences.integrations,
        rawMessage,
      ),
      userRoles: sanitizeExtractedField(
        extraction.technicalPreferences.userRoles,
        rawMessage,
      ),
      securityAndPerformance: sanitizeExtractedField(
        extraction.technicalPreferences.securityAndPerformance,
        rawMessage,
      ),
    },
    designPreferences: sanitizeExtractedField(
      extraction.designPreferences,
      rawMessage,
    ),
    constraints: sanitizeExtractedField(extraction.constraints, rawMessage),
  };
}

/**
 * Verifies `sourceQuote` strings on Gemini requirement analysis items against
 * the actual submitted brief text so fabricated quotes are stripped safely.
 */
export function enforceAnalysisEvidence(
  analysis: GeminiAnalysisOutput,
  brief: AnalyzeRequestInput,
): GeminiAnalysisOutput {
  const sourceCorpus = [
    brief.description,
    brief.mainObjectives,
    brief.targetAudience,
    brief.expectedFeatures.join('\n'),
    brief.additionalInfo,
    brief.projectName,
  ]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join('\n');

  return {
    ...analysis,
    confirmedRequirements: analysis.confirmedRequirements.map((item) => ({
      ...item,
      sourceQuote: verifyExactSourceQuote(sourceCorpus, item.sourceQuote),
    })),
    unclearRequirements: analysis.unclearRequirements.map((item) => {
      const verifiedQuote =
        verifyExactSourceQuote(sourceCorpus, item.sourceQuote) ??
        verifyExactSourceQuote(sourceCorpus, item.originalStatement);
      return {
        ...item,
        sourceQuote: verifiedQuote,
      };
    }),
  };
}

function significantTokens(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 4);
}

function textOverlapsAny(haystack: string, needles: string[]): boolean {
  const lower = haystack.toLowerCase();
  return needles.some((needle) => {
    const tokens = significantTokens(needle);
    if (tokens.length === 0) return false;
    const matchedCount = tokens.filter((token) => lower.includes(token)).length;
    return matchedCount >= Math.min(2, tokens.length);
  });
}

function isQuestionAnsweredServer(
  answer?: GenerateBriefRequestInput['clarification'] extends infer C
    ? C extends { answers: Record<string, infer A> }
      ? A
      : never
    : never,
): boolean {
  if (!answer || answer.skipped) return false;
  return answer.selectedValues.length > 0 || answer.customText.trim().length > 0;
}

/**
 * Deterministic guardrail for generated project briefs:
 * - Unanswered Missing and Unclear requirements stay explicitly labelled "To be confirmed".
 * - Inferred/unanswered items are never silently promoted to "Confirmed".
 */
export function enforceBriefGuardrails(
  generated: GeminiBriefOutput,
  input: GenerateBriefRequestInput,
): GeminiBriefOutput {
  const questions = input.clarification?.questions ?? [];
  const answers = input.clarification?.answers ?? {};

  const answeredContextStrings: string[] = [];
  const unansweredOrSkippedQuestions: typeof questions = [];

  for (const question of questions) {
    const ans = answers[question.id];
    if (isQuestionAnsweredServer(ans)) {
      answeredContextStrings.push(
        `${question.title} ${question.sourceTag} ${question.category} ${ans.selectedValues.join(' ')} ${ans.customText}`,
      );
    } else {
      unansweredOrSkippedQuestions.push(question);
    }
  }

  const answeredHaystack = answeredContextStrings.join(' ').toLowerCase();
  const confirmedBriefHaystack = [
    input.brief.description,
    input.brief.mainObjectives,
    input.brief.expectedFeatures.join(' '),
    input.brief.additionalInfo,
    answeredHaystack,
  ]
    .join(' ')
    .toLowerCase();

  const unansweredMissing = input.analysis.missingInformation.filter(
    (m) =>
      !answeredHaystack ||
      !textOverlapsAny(answeredHaystack, [`${m.area} ${m.title}`]),
  );

  const unansweredUnclear = input.analysis.unclearRequirements.filter(
    (u) =>
      !answeredHaystack ||
      !textOverlapsAny(answeredHaystack, [u.vagueTerm, u.originalStatement]),
  );

  const inferredAssumptions = (input.analysis.importantAssumptions ?? []).filter(
    (note) => /\binferred\b/i.test(note),
  );

  const unconfirmedTitles = [
    ...unansweredMissing.map((m) => `${m.area} ${m.title}`),
    ...unansweredUnclear.map((u) => `${u.vagueTerm} ${u.originalStatement}`),
    ...inferredAssumptions,
    ...unansweredOrSkippedQuestions.map((q) => q.title),
  ];

  // 1. Protect Functional Requirements from accidental promotion
  const functionalRequirements = generated.functionalRequirements.map((fr) => {
    const text = `${fr.name} ${fr.description}`;
    const isInExpectedFeatures = input.brief.expectedFeatures.some((feat) =>
      textOverlapsAny(text, [feat]),
    );
    const matchesUnconfirmed =
      !isInExpectedFeatures && textOverlapsAny(text, unconfirmedTitles);

    if (fr.status === 'Needs Clarification' || matchesUnconfirmed) {
      return { ...fr, status: 'To be confirmed' as const };
    }
    return fr;
  });

  // 2. Protect In-Scope vs Out-of-Scope / To be confirmed
  const demotedToOutOfScope: GeminiBriefOutput['outOfScope'] = [];
  const inScope = generated.inScope.filter((item) => {
    const isDeclaredInferredOrUnconfirmed =
      /\b(inferred|assumption|missing|unclear|unanswered|skipped|to be confirmed)\b/i.test(
        item.source,
      );
    const isInExpectedFeatures = input.brief.expectedFeatures.some((feat) =>
      textOverlapsAny(`${item.title} ${item.detail}`, [feat]),
    );

    if (
      isDeclaredInferredOrUnconfirmed ||
      (!isInExpectedFeatures &&
        textOverlapsAny(`${item.title} ${item.detail}`, [
          ...inferredAssumptions,
          ...unansweredOrSkippedQuestions.map((q) => q.title),
        ]))
    ) {
      demotedToOutOfScope.push({
        id: item.id,
        title: item.title,
        detail: `To be confirmed — ${item.detail}`,
        source: 'To be confirmed',
      });
      return false;
    }
    return true;
  });

  const outOfScope = [
    ...generated.outOfScope.map((item) => ({
      ...item,
      source:
        /skipped|unanswered|unconfirmed|missing|unclear|to be confirmed/i.test(
          item.source,
        )
          ? 'To be confirmed'
          : item.source,
      detail: item.detail.toLowerCase().includes('to be confirmed')
        ? item.detail
        : `To be confirmed — ${item.detail}`,
    })),
    ...demotedToOutOfScope,
  ];

  const existingScopeText = outOfScope
    .map((o) => `${o.title} ${o.detail}`)
    .join(' ');

  for (const missing of unansweredMissing) {
    if (!textOverlapsAny(existingScopeText, [missing.title, missing.area])) {
      outOfScope.push({
        id: `scope-tbc-${missing.id}`,
        title: `${missing.title} (Missing)`,
        detail: `To be confirmed — ${missing.whyItMatters}`,
        source: 'To be confirmed',
      });
    }
  }

  for (const unclear of unansweredUnclear) {
    if (
      !textOverlapsAny(existingScopeText, [
        unclear.vagueTerm,
        unclear.originalStatement,
      ])
    ) {
      outOfScope.push({
        id: `scope-tbc-${unclear.id}`,
        title: `${unclear.vagueTerm} (Unclear)`,
        detail: `To be confirmed — "${unclear.originalStatement}" requires measurable acceptance criteria.`,
        source: 'To be confirmed',
      });
    }
  }

  // 3. Protect Non-Functional Requirements
  const nonFunctionalRequirements = generated.nonFunctionalRequirements.map(
    (nfr) => {
      if (nfr.status === 'Needs clarification' || nfr.status === 'Not specified') {
        return { ...nfr, status: 'To be confirmed' as const };
      }
      if (nfr.status === 'Confirmed') {
        const matchesUnansweredGap = textOverlapsAny(
          `${nfr.category} ${nfr.specification}`,
          [
            ...unansweredMissing.map((m) => `${m.area} ${m.title}`),
            ...unansweredUnclear.map((u) => u.vagueTerm),
          ],
        );
        const hasSignal =
          answeredHaystack.includes(nfr.category.toLowerCase()) ||
          textOverlapsAny(confirmedBriefHaystack, [nfr.specification]);

        if (matchesUnansweredGap || (!hasSignal && /not specified|needs|unclear/i.test(nfr.specification))) {
          return {
            ...nfr,
            specification: nfr.specification.toLowerCase().includes('to be confirmed')
              ? nfr.specification
              : `To be confirmed — ${nfr.specification}`,
            status: 'To be confirmed' as const,
          };
        }
      }
      return nfr;
    },
  );

  // 4. Protect User Roles & Technical Requirements
  const roles = generated.userRoles.roles.map((role) => {
    if (
      role.status !== 'Confirmed' ||
      /not specified|inferred|to be confirmed/i.test(
        `${role.role} ${role.permissions}`,
      )
    ) {
      return {
        ...role,
        status: 'To be confirmed' as const,
      };
    }
    return role;
  });

  const technicalRequirements = generated.technicalRequirements.map((tech) => {
    if (
      tech.status !== 'Confirmed' ||
      /not specified|needs confirmation|to be confirmed/i.test(tech.value)
    ) {
      return {
        ...tech,
        status: 'To be confirmed' as const,
      };
    }
    return tech;
  });

  // 5. Ensure Risks & Open Questions explicitly list unanswered Missing / Unclear as To be confirmed
  const unresolvedRequirements = [
    ...generated.risksAndOpenQuestions.unresolvedRequirements.map((entry) =>
      entry.toLowerCase().includes('to be confirmed')
        ? entry
        : `${entry} — To be confirmed`,
    ),
  ];

  for (const missing of unansweredMissing) {
    if (!unresolvedRequirements.some((u) => u.includes(missing.title))) {
      unresolvedRequirements.push(
        `${missing.title} (${missing.priority} Priority) — To be confirmed`,
      );
    }
  }

  for (const unclear of unansweredUnclear) {
    if (!unresolvedRequirements.some((u) => u.includes(unclear.vagueTerm))) {
      unresolvedRequirements.push(
        `${unclear.vagueTerm}: "${unclear.originalStatement}" — To be confirmed`,
      );
    }
  }

  return {
    ...generated,
    inScope,
    outOfScope,
    functionalRequirements,
    nonFunctionalRequirements,
    userRoles: {
      ...generated.userRoles,
      roles,
    },
    technicalRequirements,
    risksAndOpenQuestions: {
      ...generated.risksAndOpenQuestions,
      unresolvedRequirements,
      remainingQuestions:
        generated.risksAndOpenQuestions.remainingQuestions.length > 0
          ? generated.risksAndOpenQuestions.remainingQuestions
          : unansweredOrSkippedQuestions.map((q) => `${q.title} (To be confirmed)`),
    },
  };
}
