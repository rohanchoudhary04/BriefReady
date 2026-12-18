import { compileGeneratedProjectBrief } from './briefGeneratorService';
import { createClarificationSession } from './clarificationQuestionEngine';
import { calculateWeightedCompleteness } from './completenessScoringService';
import { extractClientMessageRuleBased } from './messageExtractionEngine';
import { analyzeProjectBrief } from './requirementAnalysisEngine';
import { verifyExactSourceQuote } from '@/lib/evidenceUtils';
import { API_BASE_ORIGIN, resolveApiUrl } from '@/lib/apiConfig';
import type {
  AiExecutionMode,
  AnalyzedProjectRecord,
  RequirementAnalysisResult,
  SubmittedProjectBrief,
} from '@/types/brief';
import type { ClarificationSession } from '@/types/clarification';
import type { ClientMessageExtraction } from '@/types/extraction';
import type { GeneratedProjectBrief } from '@/types/generatedBrief';

const AI_REQUEST_TIMEOUT_MS = 55000;
const HEALTH_CHECK_TIMEOUT_MS = 15000;

export interface BackendHealthStatus {
  reachable: boolean;
  geminiConfigured: boolean;
  model: string;
}

export interface AiExecutionOutcome<T> {
  mode: AiExecutionMode;
  model?: string;
  fallbackReason?: string;
  data: T;
}

interface BackendSuccessPayload<T> {
  ok: true;
  mode: 'gemini';
  model: string;
  data: T;
}

interface BackendErrorPayload {
  ok?: false;
  code?: string;
  message?: string;
}

async function postAiJson<TResponse>(
  path: string,
  payload: unknown,
): Promise<{ mode: 'gemini'; model: string; data: TResponse }> {
  const controller = new AbortController();
  const timer = window.setTimeout(
    () => controller.abort(),
    AI_REQUEST_TIMEOUT_MS,
  );

  try {
    const response = await fetch(resolveApiUrl(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const json = (await response.json().catch(() => null)) as
      | BackendSuccessPayload<TResponse>
      | BackendErrorPayload
      | null;

    if (!response.ok || !json || json.ok !== true) {
      if (response.status === 405 && !API_BASE_ORIGIN) {
        throw new Error(
          'Frontend VITE_API_URL is missing in this build, so POST hit the static host (HTTP 405).',
        );
      }
      const msg =
        (json && 'message' in json && typeof json.message === 'string'
          ? json.message
          : null) ?? `Backend returned status ${response.status}.`;
      throw new Error(msg);
    }

    if (!json.data || typeof json.data !== 'object') {
      throw new Error('Backend returned an unexpected AI payload.');
    }

    return {
      mode: 'gemini',
      model: json.model || 'gemini-3.5-flash-lite',
      data: json.data,
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('AI request timed out. Using Demo Rule-Based Engine.');
    }
    if (
      error instanceof TypeError ||
      (error instanceof Error && /failed to fetch/i.test(error.message))
    ) {
      const targetLabel = API_BASE_ORIGIN || window.location.origin;
      throw new Error(
        `Unable to reach AI backend (${targetLabel}). Check Render availability or CORS CLIENT_ORIGIN configuration.`,
      );
    }
    throw error instanceof Error
      ? error
      : new Error('Unable to connect to AI backend.');
  } finally {
    window.clearTimeout(timer);
  }
}

export async function checkBackendHealth(): Promise<BackendHealthStatus> {
  const controller = new AbortController();
  const timer = window.setTimeout(
    () => controller.abort(),
    HEALTH_CHECK_TIMEOUT_MS,
  );

  try {
    const response = await fetch(resolveApiUrl('/api/health'), {
      signal: controller.signal,
    });
    if (!response.ok) {
      return { reachable: false, geminiConfigured: false, model: 'unknown' };
    }
    const json = (await response.json()) as {
      geminiConfigured?: boolean;
      model?: string;
    };
    return {
      reachable: true,
      geminiConfigured: Boolean(json.geminiConfigured),
      model: json.model ?? 'gemini-3.5-flash-lite',
    };
  } catch {
    return { reachable: false, geminiConfigured: false, model: 'unknown' };
  } finally {
    window.clearTimeout(timer);
  }
}

function sanitizeExtractedFieldClient<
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

export async function extractClientMessageWithAi(
  rawMessage: string,
  optionalProjectName?: string,
  projectId?: string,
): Promise<AiExecutionOutcome<ClientMessageExtraction>> {
  const id = projectId ?? `brief-${Date.now()}`;
  try {
    const remote = await postAiJson<ClientMessageExtraction>(
      '/api/ai/extract-message',
      {
        projectId: id,
        optionalProjectName: optionalProjectName?.trim() || undefined,
        rawMessage,
      },
    );
    const verified: ClientMessageExtraction = {
      ...remote.data,
      projectId: id,
      rawMessage,
      optionalProjectName: optionalProjectName?.trim() || undefined,
      engineLabel: 'Gemini AI',
      aiMode: 'gemini',
      aiModel: remote.model,
      overview: {
        projectName: sanitizeExtractedFieldClient(
          remote.data.overview.projectName,
          rawMessage,
        ),
        projectCategory: sanitizeExtractedFieldClient(
          remote.data.overview.projectCategory,
          rawMessage,
        ),
        projectDescription: sanitizeExtractedFieldClient(
          remote.data.overview.projectDescription,
          rawMessage,
        ),
      },
      objectives: sanitizeExtractedFieldClient(remote.data.objectives, rawMessage),
      targetAudience: sanitizeExtractedFieldClient(
        remote.data.targetAudience,
        rawMessage,
      ),
      featuresAndRequirements: remote.data.featuresAndRequirements.map((item) =>
        sanitizeExtractedFieldClient(item, rawMessage),
      ),
      timelineAndBudget: {
        timeline: sanitizeExtractedFieldClient(
          remote.data.timelineAndBudget.timeline,
          rawMessage,
        ),
        budget: sanitizeExtractedFieldClient(
          remote.data.timelineAndBudget.budget,
          rawMessage,
        ),
      },
      technicalPreferences: {
        technologies: sanitizeExtractedFieldClient(
          remote.data.technicalPreferences.technologies,
          rawMessage,
        ),
        integrations: sanitizeExtractedFieldClient(
          remote.data.technicalPreferences.integrations,
          rawMessage,
        ),
        userRoles: sanitizeExtractedFieldClient(
          remote.data.technicalPreferences.userRoles,
          rawMessage,
        ),
        securityAndPerformance: sanitizeExtractedFieldClient(
          remote.data.technicalPreferences.securityAndPerformance,
          rawMessage,
        ),
      },
      designPreferences: sanitizeExtractedFieldClient(
        remote.data.designPreferences,
        rawMessage,
      ),
      constraints: sanitizeExtractedFieldClient(
        remote.data.constraints,
        rawMessage,
      ),
    };

    return {
      mode: 'gemini',
      model: remote.model,
      data: verified,
    };
  } catch (error) {
    const reason =
      error instanceof Error
        ? error.message
        : 'Gemini AI unavailable; switched to Demo Rule-Based Engine.';
    const fallback = extractClientMessageRuleBased(
      rawMessage,
      optionalProjectName,
      id,
    );
    return {
      mode: 'fallback',
      fallbackReason: reason,
      data: {
        ...fallback,
        engineLabel: 'Demo Rule-Based Engine',
        aiMode: 'fallback',
        fallbackReason: reason,
      },
    };
  }
}

export async function analyzeRequirementsWithAi(
  brief: SubmittedProjectBrief,
): Promise<AiExecutionOutcome<RequirementAnalysisResult>> {
  try {
    const remote = await postAiJson<RequirementAnalysisResult>(
      '/api/ai/analyze',
      brief,
    );
    const sourceCorpus = [
      brief.description,
      brief.mainObjectives,
      brief.targetAudience,
      brief.expectedFeatures.join('\n'),
      brief.additionalInfo,
      brief.projectName,
    ]
      .filter(Boolean)
      .join('\n');

    const verifiedConfirmed = remote.data.confirmedRequirements.map((item) => ({
      ...item,
      sourceQuote: verifyExactSourceQuote(sourceCorpus, item.sourceQuote),
    }));
    const verifiedUnclear = remote.data.unclearRequirements.map((item) => ({
      ...item,
      sourceQuote: verifyExactSourceQuote(
        sourceCorpus,
        item.sourceQuote ?? item.originalStatement,
      ),
    }));

    const scored = calculateWeightedCompleteness({
      brief,
      confirmed: verifiedConfirmed,
      missing: remote.data.missingInformation,
      unclear: verifiedUnclear,
    });
    return {
      mode: 'gemini',
      model: remote.model,
      data: {
        ...remote.data,
        confirmedRequirements: verifiedConfirmed,
        unclearRequirements: verifiedUnclear,
        projectId: brief.id,
        completenessScore: scored.totalScore,
        categoryBreakdown: scored.breakdown,
        engineLabel: 'Gemini AI',
        aiMode: 'gemini',
        aiModel: remote.model,
      },
    };
  } catch (error) {
    const reason =
      error instanceof Error
        ? error.message
        : 'Gemini AI unavailable; switched to Demo Rule-Based Engine.';
    const fallback = analyzeProjectBrief(brief);
    return {
      mode: 'fallback',
      fallbackReason: reason,
      data: {
        ...fallback,
        engineLabel: 'Demo Rule-Based Engine',
        aiMode: 'fallback',
        fallbackReason: reason,
      },
    };
  }
}

export async function generateQuestionsWithAi(
  record: AnalyzedProjectRecord,
): Promise<AiExecutionOutcome<ClarificationSession>> {
  try {
    const remote = await postAiJson<
      Omit<ClarificationSession, 'answers'> & { answers?: ClarificationSession['answers'] }
    >('/api/ai/questions', {
      brief: record.brief,
      analysis: record.analysis,
    });

    return {
      mode: 'gemini',
      model: remote.model,
      data: {
        ...remote.data,
        projectId: record.brief.id,
        engineLabel: 'Gemini AI',
        aiMode: 'gemini',
        aiModel: remote.model,
        answers: record.clarification?.answers ?? {},
      },
    };
  } catch (error) {
    const reason =
      error instanceof Error
        ? error.message
        : 'Gemini AI unavailable; switched to Demo Rule-Based Engine.';
    const fallback = createClarificationSession(record);
    return {
      mode: 'fallback',
      fallbackReason: reason,
      data: {
        ...fallback,
        engineLabel: 'Demo Rule-Based Engine',
        aiMode: 'fallback',
        fallbackReason: reason,
        answers: record.clarification?.answers ?? {},
      },
    };
  }
}

export async function generateBriefWithAi(
  record: AnalyzedProjectRecord,
): Promise<AiExecutionOutcome<GeneratedProjectBrief>> {
  try {
    const remote = await postAiJson<GeneratedProjectBrief>(
      '/api/ai/generate-brief',
      {
        brief: record.brief,
        analysis: record.analysis,
        clarification: record.clarification
          ? {
              questions: record.clarification.questions,
              answers: record.clarification.answers,
            }
          : undefined,
      },
    );

    return {
      mode: 'gemini',
      model: remote.model,
      data: {
        ...remote.data,
        projectId: record.brief.id,
        generatorLabel: 'Gemini AI',
        aiMode: 'gemini',
        aiModel: remote.model,
      },
    };
  } catch (error) {
    const reason =
      error instanceof Error
        ? error.message
        : 'Gemini AI unavailable; switched to Demo Rule-Based Engine.';
    const fallback = compileGeneratedProjectBrief(record);
    return {
      mode: 'fallback',
      fallbackReason: reason,
      data: {
        ...fallback,
        generatorLabel: 'Demo Rule-Based Engine',
        aiMode: 'fallback',
        fallbackReason: reason,
      },
    };
  }
}
