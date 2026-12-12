import { deriveProjectStatus } from '@/data/sampleProjects';
import { getSupabaseClient } from '@/lib/supabase';
import { analyzeProjectBrief } from '@/services/requirementAnalysisEngine';
import type {
  AiEngineLabel,
  AiExecutionMode,
  AnalyzedProjectRecord,
  CompletenessCategoryScore,
  ConfirmedRequirement,
  MissingInformationItem,
  PriorityLevel,
  ProjectCategory,
  ProjectRiskItem,
  ProjectTimeline,
  RequirementAnalysisResult,
  SubmittedProjectBrief,
  UnclearRequirementItem,
} from '@/types/brief';
import {
  isQuestionAnswered,
  type ClarificationAnswer,
  type ClarificationQuestion,
  type ClarificationSession,
  type QuestionAnswerType,
  type QuestionCategory,
  type QuestionOption,
} from '@/types/clarification';
import type { ClientMessageExtraction } from '@/types/extraction';
import type {
  DeliverableChecklistItem,
  FunctionalRequirementItem,
  GeneratedBriefOverview,
  GeneratedProjectBrief,
  NonFunctionalRequirementItem,
  ProjectFeatureChecklistItem,
  ScopeItem,
  TechnicalRequirementEntry,
  UserRoleEntry,
} from '@/types/generatedBrief';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string | undefined | null): boolean {
  return Boolean(value && UUID_REGEX.test(value.trim()));
}

export function createUuid(): string {
  return crypto.randomUUID();
}

interface ProjectRow {
  id: string;
  user_id: string;
  client_project_key: string | null;
  project_name: string;
  raw_client_message: string | null;
  optional_project_name: string | null;
  category: ProjectCategory;
  timeline: ProjectTimeline;
  status: 'Completed' | 'In Progress' | 'Needs Clarification';
  description: string;
  target_audience: string;
  main_objectives: string;
  expected_features: string[];
  additional_info: string;
  is_sample_demo: boolean;
  submitted_at: string;
  created_at: string;
  updated_at: string;
}

interface AnalysisRow {
  id: string;
  project_id: string;
  user_id: string;
  completeness_score: number;
  category_breakdown: CompletenessCategoryScore[];
  extracted_requirements: ClientMessageExtraction | Record<string, never>;
  confirmed_requirements: ConfirmedRequirement[];
  inferred_information: unknown[];
  unclear_requirements: UnclearRequirementItem[];
  missing_information: MissingInformationItem[];
  potential_risks: ProjectRiskItem[];
  important_assumptions: string[];
  description_suggestions: string[];
  engine_label: AiEngineLabel;
  ai_mode: AiExecutionMode | null;
  ai_model: string | null;
  fallback_reason: string | null;
  analyzed_at: string;
  created_at: string;
  updated_at: string;
}

interface ClarificationQuestionRow {
  id: string;
  project_id: string;
  user_id: string;
  client_question_key: string | null;
  sort_order: number;
  question_text: string;
  why_it_matters: string;
  category: QuestionCategory;
  priority: PriorityLevel;
  answer_type: QuestionAnswerType;
  options: QuestionOption[] | null;
  is_required: boolean;
  allow_custom_answer: boolean;
  placeholder: string | null;
  source_tag: string;
  engine_label: AiEngineLabel;
  ai_mode: AiExecutionMode | null;
  ai_model: string | null;
  created_at: string;
  updated_at: string;
}

interface ClarificationAnswerRow {
  id: string;
  question_id: string;
  project_id: string;
  user_id: string;
  selected_values: string[];
  custom_text: string;
  answer_value: { selectedValues?: string[]; customText?: string } | null;
  answer_status: 'answered' | 'skipped' | 'unanswered';
  is_skipped: boolean;
  answered_at: string | null;
  created_at: string;
  updated_at: string;
}

interface ProjectBriefRow {
  id: string;
  project_id: string;
  user_id: string;
  generator_label: AiEngineLabel;
  ai_mode: AiExecutionMode | null;
  ai_model: string | null;
  fallback_reason: string | null;
  overview: GeneratedBriefOverview;
  in_scope: ScopeItem[];
  out_of_scope: ScopeItem[];
  functional_requirements: FunctionalRequirementItem[];
  non_functional_requirements: NonFunctionalRequirementItem[];
  user_roles: { targetAudience: string; roles: UserRoleEntry[] };
  features: ProjectFeatureChecklistItem[];
  technical_requirements: TechnicalRequirementEntry[];
  timeline_section: {
    expectedDuration: ProjectTimeline;
    milestones: string[];
    deadlines: string;
  };
  risks_and_open_questions: {
    risks: ProjectRiskItem[];
    unresolvedRequirements: string[];
    remainingQuestions: string[];
    assumptions: string[];
  };
  deliverables: DeliverableChecklistItem[];
  brief_content: GeneratedProjectBrief | Record<string, never>;
  generated_at: string;
  created_at: string;
  updated_at: string;
}

/**
 * Resolves the verified authenticated Supabase user from the active session.
 * Never trusts a user ID supplied by frontend form input.
 */
async function requireAuthenticatedUser(): Promise<{
  userId: string;
  displayName: string;
}> {
  const client = getSupabaseClient();
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) {
    throw new Error(
      'Your authentication session has expired. Please sign in again.',
    );
  }
  const meta = data.user.user_metadata as
    | { full_name?: string; display_name?: string }
    | undefined;
  const displayName =
    meta?.full_name?.trim() ||
    meta?.display_name?.trim() ||
    data.user.email?.split('@')[0] ||
    'BriefReady User';

  return { userId: data.user.id, displayName };
}

function extractInferredItems(
  extraction: ClientMessageExtraction | undefined,
  assumptions: string[],
): unknown[] {
  if (!extraction) {
    return assumptions.filter((item) => /inferred/i.test(item));
  }
  const inferredFields = [
    extraction.overview.projectName,
    extraction.overview.projectCategory,
    extraction.objectives,
    extraction.targetAudience,
    extraction.technicalPreferences.technologies,
    extraction.technicalPreferences.integrations,
    extraction.technicalPreferences.userRoles,
  ]
    .filter((f) => f.status === 'inferred')
    .map((f) => ({
      kind: 'field',
      id: f.id,
      label: f.label,
      value: f.value,
      confidence: f.confidence,
      sourceQuote: f.sourceQuote,
    }));

  const inferredReqs = extraction.featuresAndRequirements
    .filter((r) => r.status === 'inferred')
    .map((r) => ({
      kind: 'requirement',
      id: r.id,
      title: r.title,
      description: r.description,
      confidence: r.confidence,
      sourceQuote: r.sourceQuote,
    }));

  return [...inferredFields, ...inferredReqs];
}

function hydrateExtraction(
  raw: AnalysisRow['extracted_requirements'],
  projectId: string,
): ClientMessageExtraction | undefined {
  if (!raw || typeof raw !== 'object' || !('overview' in raw)) {
    return undefined;
  }
  return {
    ...(raw as ClientMessageExtraction),
    projectId,
  };
}

function hydrateAnalysis(
  row: AnalysisRow | undefined,
  brief: SubmittedProjectBrief,
): RequirementAnalysisResult {
  if (!row) {
    return analyzeProjectBrief(brief);
  }
  return {
    projectId: brief.id,
    engineLabel: row.engine_label,
    aiMode: row.ai_mode ?? undefined,
    aiModel: row.ai_model ?? undefined,
    fallbackReason: row.fallback_reason ?? undefined,
    analyzedAt: row.analyzed_at,
    completenessScore: row.completeness_score,
    categoryBreakdown: Array.isArray(row.category_breakdown)
      ? row.category_breakdown
      : undefined,
    confirmedRequirements: Array.isArray(row.confirmed_requirements)
      ? row.confirmed_requirements
      : [],
    missingInformation: Array.isArray(row.missing_information)
      ? row.missing_information
      : [],
    unclearRequirements: Array.isArray(row.unclear_requirements)
      ? row.unclear_requirements
      : [],
    potentialRisks: Array.isArray(row.potential_risks)
      ? row.potential_risks
      : [],
    importantAssumptions: Array.isArray(row.important_assumptions)
      ? row.important_assumptions
      : [],
    descriptionSuggestions: Array.isArray(row.description_suggestions)
      ? row.description_suggestions
      : [],
  };
}

function hydrateClarification(
  projectRow: ProjectRow,
  questionRows: ClarificationQuestionRow[],
  answerRows: ClarificationAnswerRow[],
  briefRow?: ProjectBriefRow,
): ClarificationSession | undefined {
  if (questionRows.length === 0) return undefined;

  const sortedQuestions = [...questionRows].sort(
    (a, b) => a.sort_order - b.sort_order,
  );
  const questions: ClarificationQuestion[] = sortedQuestions.map((row) => ({
    id: row.id,
    projectId: projectRow.id,
    category: row.category,
    title: row.question_text,
    whyItMatters: row.why_it_matters,
    priority: row.priority,
    required: row.is_required,
    answerType: row.answer_type,
    options: Array.isArray(row.options) ? row.options : undefined,
    allowCustomAnswer: row.allow_custom_answer,
    placeholder: row.placeholder ?? undefined,
    sourceTag: row.source_tag,
  }));

  const answers: Record<string, ClarificationAnswer> = {};
  for (const row of answerRows) {
    answers[row.question_id] = {
      questionId: row.question_id,
      selectedValues: Array.isArray(row.selected_values)
        ? row.selected_values
        : [],
      customText: row.custom_text ?? '',
      skipped: row.is_skipped,
      updatedAt: row.answered_at ?? row.updated_at,
    };
  }

  const firstQuestion = sortedQuestions[0];
  const latestUpdate = [
    ...sortedQuestions.map((q) => q.updated_at),
    ...answerRows.map((a) => a.updated_at),
  ]
    .sort()
    .at(-1);

  return {
    projectId: projectRow.id,
    engineLabel: firstQuestion.engine_label,
    aiMode: firstQuestion.ai_mode ?? undefined,
    aiModel: firstQuestion.ai_model ?? undefined,
    generatedAt: firstQuestion.created_at,
    updatedAt: latestUpdate ?? firstQuestion.updated_at,
    completedAt:
      projectRow.status === 'Completed' || briefRow
        ? (briefRow?.generated_at ?? projectRow.updated_at)
        : undefined,
    questions,
    answers,
  };
}

function hydrateGeneratedBrief(
  row: ProjectBriefRow | undefined,
  projectId: string,
): GeneratedProjectBrief | undefined {
  if (!row) return undefined;
  if (
    row.brief_content &&
    typeof row.brief_content === 'object' &&
    'overview' in row.brief_content
  ) {
    return {
      ...(row.brief_content as GeneratedProjectBrief),
      projectId,
      generatorLabel: row.generator_label,
      aiMode: row.ai_mode ?? undefined,
      aiModel: row.ai_model ?? undefined,
      fallbackReason: row.fallback_reason ?? undefined,
      generatedAt: row.generated_at,
      updatedAt: row.updated_at,
      overview: row.overview,
      inScope: Array.isArray(row.in_scope) ? row.in_scope : [],
      outOfScope: Array.isArray(row.out_of_scope) ? row.out_of_scope : [],
      functionalRequirements: Array.isArray(row.functional_requirements)
        ? row.functional_requirements
        : [],
      nonFunctionalRequirements: Array.isArray(row.non_functional_requirements)
        ? row.non_functional_requirements
        : [],
      userRoles: row.user_roles,
      features: Array.isArray(row.features) ? row.features : [],
      technicalRequirements: Array.isArray(row.technical_requirements)
        ? row.technical_requirements
        : [],
      timelineSection: row.timeline_section,
      risksAndOpenQuestions: row.risks_and_open_questions,
      deliverables: Array.isArray(row.deliverables) ? row.deliverables : [],
    };
  }
  return {
    projectId,
    generatorLabel: row.generator_label,
    aiMode: row.ai_mode ?? undefined,
    aiModel: row.ai_model ?? undefined,
    fallbackReason: row.fallback_reason ?? undefined,
    generatedAt: row.generated_at,
    updatedAt: row.updated_at,
    overview: row.overview,
    inScope: Array.isArray(row.in_scope) ? row.in_scope : [],
    outOfScope: Array.isArray(row.out_of_scope) ? row.out_of_scope : [],
    functionalRequirements: Array.isArray(row.functional_requirements)
      ? row.functional_requirements
      : [],
    nonFunctionalRequirements: Array.isArray(row.non_functional_requirements)
      ? row.non_functional_requirements
      : [],
    userRoles: row.user_roles,
    features: Array.isArray(row.features) ? row.features : [],
    technicalRequirements: Array.isArray(row.technical_requirements)
      ? row.technical_requirements
      : [],
    timelineSection: row.timeline_section,
    risksAndOpenQuestions: row.risks_and_open_questions,
    deliverables: Array.isArray(row.deliverables) ? row.deliverables : [],
  };
}

export const supabaseProjectRepository = {
  /**
   * Ensures a profiles row exists for the authenticated user (safe no-op if already created by trigger).
   */
  async ensureProfile(): Promise<void> {
    const client = getSupabaseClient();
    const { userId, displayName } = await requireAuthenticatedUser();
    const { error } = await client.from('profiles').upsert(
      {
        id: userId,
        display_name: displayName,
      },
      { onConflict: 'id', ignoreDuplicates: true },
    );
    if (error) {
      throw new Error(`Failed to verify user profile: ${error.message}`);
    }
  },

  /**
   * Fetches all projects and related analyses, questions, answers, and briefs
   * owned by the currently authenticated Supabase user (enforced by RLS).
   */
  async fetchAllUserProjects(): Promise<AnalyzedProjectRecord[]> {
    const client = getSupabaseClient();
    const { userId } = await requireAuthenticatedUser();

    const { data: projectRows, error: projectsError } = await client
      .from('projects')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (projectsError) {
      throw new Error(`Unable to load projects: ${projectsError.message}`);
    }

    const rows = (projectRows ?? []) as ProjectRow[];
    if (rows.length === 0) {
      return [];
    }

    const projectIds = rows.map((p) => p.id);

    const [analysesRes, questionsRes, answersRes, briefsRes] = await Promise.all([
      client.from('analyses').select('*').in('project_id', projectIds),
      client
        .from('clarification_questions')
        .select('*')
        .in('project_id', projectIds)
        .order('sort_order', { ascending: true }),
      client
        .from('clarification_answers')
        .select('*')
        .in('project_id', projectIds),
      client.from('project_briefs').select('*').in('project_id', projectIds),
    ]);

    if (analysesRes.error) {
      throw new Error(
        `Unable to load project analyses: ${analysesRes.error.message}`,
      );
    }
    if (questionsRes.error) {
      throw new Error(
        `Unable to load clarification questions: ${questionsRes.error.message}`,
      );
    }
    if (answersRes.error) {
      throw new Error(
        `Unable to load clarification answers: ${answersRes.error.message}`,
      );
    }
    if (briefsRes.error) {
      throw new Error(
        `Unable to load generated briefs: ${briefsRes.error.message}`,
      );
    }

    const analysisByProject = new Map<string, AnalysisRow>();
    for (const row of (analysesRes.data ?? []) as AnalysisRow[]) {
      analysisByProject.set(row.project_id, row);
    }

    const questionsByProject = new Map<string, ClarificationQuestionRow[]>();
    for (const row of (questionsRes.data ?? []) as ClarificationQuestionRow[]) {
      const list = questionsByProject.get(row.project_id) ?? [];
      list.push(row);
      questionsByProject.set(row.project_id, list);
    }

    const answersByProject = new Map<string, ClarificationAnswerRow[]>();
    for (const row of (answersRes.data ?? []) as ClarificationAnswerRow[]) {
      const list = answersByProject.get(row.project_id) ?? [];
      list.push(row);
      answersByProject.set(row.project_id, list);
    }

    const briefByProject = new Map<string, ProjectBriefRow>();
    for (const row of (briefsRes.data ?? []) as ProjectBriefRow[]) {
      briefByProject.set(row.project_id, row);
    }

    return rows.map((pRow) => {
      const brief: SubmittedProjectBrief = {
        id: pRow.id,
        projectName: pRow.project_name,
        category: pRow.category,
        description: pRow.description,
        targetAudience: pRow.target_audience,
        mainObjectives: pRow.main_objectives,
        expectedFeatures: Array.isArray(pRow.expected_features)
          ? pRow.expected_features
          : [],
        timeline: pRow.timeline,
        additionalInfo: pRow.additional_info,
        submittedAt: pRow.submitted_at,
      };

      const analysisRow = analysisByProject.get(pRow.id);
      const briefRow = briefByProject.get(pRow.id);
      const questionRows = questionsByProject.get(pRow.id) ?? [];
      const answerRows = answersByProject.get(pRow.id) ?? [];

      return {
        brief,
        analysis: hydrateAnalysis(analysisRow, brief),
        rawClientMessage: pRow.raw_client_message ?? undefined,
        extraction: analysisRow
          ? hydrateExtraction(analysisRow.extracted_requirements, pRow.id)
          : undefined,
        clarification: hydrateClarification(
          pRow,
          questionRows,
          answerRows,
          briefRow,
        ),
        generatedBrief: hydrateGeneratedBrief(briefRow, pRow.id),
        isSampleDemo: pRow.is_sample_demo,
      };
    });
  },

  async saveProjectAndAnalysis(record: AnalyzedProjectRecord): Promise<void> {
    const client = getSupabaseClient();
    const { userId } = await requireAuthenticatedUser();
    const status = deriveProjectStatus(record);

    const projectPayload = {
      id: record.brief.id,
      user_id: userId,
      client_project_key: record.brief.id,
      project_name: record.brief.projectName,
      raw_client_message: record.rawClientMessage ?? null,
      optional_project_name: record.extraction?.optionalProjectName ?? null,
      category: record.brief.category,
      timeline: record.brief.timeline,
      status,
      description: record.brief.description,
      target_audience: record.brief.targetAudience,
      main_objectives: record.brief.mainObjectives,
      expected_features: record.brief.expectedFeatures,
      additional_info: record.brief.additionalInfo ?? '',
      is_sample_demo: Boolean(record.isSampleDemo),
      submitted_at: record.brief.submittedAt,
    };

    const { error: projectError } = await client
      .from('projects')
      .upsert(projectPayload, { onConflict: 'id' });

    if (projectError) {
      throw new Error(`Failed to save project: ${projectError.message}`);
    }

    const analysisPayload = {
      project_id: record.brief.id,
      user_id: userId,
      completeness_score: record.analysis.completenessScore,
      category_breakdown: record.analysis.categoryBreakdown ?? [],
      extracted_requirements: record.extraction ?? {},
      confirmed_requirements: record.analysis.confirmedRequirements,
      inferred_information: extractInferredItems(
        record.extraction,
        record.analysis.importantAssumptions ?? [],
      ),
      unclear_requirements: record.analysis.unclearRequirements,
      missing_information: record.analysis.missingInformation,
      potential_risks: record.analysis.potentialRisks,
      important_assumptions: record.analysis.importantAssumptions ?? [],
      description_suggestions: record.analysis.descriptionSuggestions ?? [],
      engine_label: record.analysis.engineLabel,
      ai_mode: record.analysis.aiMode ?? null,
      ai_model: record.analysis.aiModel ?? null,
      fallback_reason: record.analysis.fallbackReason ?? null,
      analyzed_at: record.analysis.analyzedAt,
    };

    const { error: analysisError } = await client
      .from('analyses')
      .upsert(analysisPayload, { onConflict: 'project_id' });

    if (analysisError) {
      throw new Error(`Failed to save AI analysis: ${analysisError.message}`);
    }
  },

  /**
   * Syncs clarification questions for a project cleanly (assigning valid UUIDs
   * while preserving original client_question_key values and matching answers).
   */
  async saveClarificationQuestions(
    projectId: string,
    session: ClarificationSession,
    status?: 'Completed' | 'In Progress' | 'Needs Clarification',
  ): Promise<ClarificationSession> {
    const client = getSupabaseClient();
    const { userId } = await requireAuthenticatedUser();

    const { data: existingRows, error: fetchErr } = await client
      .from('clarification_questions')
      .select('id, client_question_key')
      .eq('project_id', projectId);

    if (fetchErr) {
      throw new Error(
        `Failed to load existing clarification questions: ${fetchErr.message}`,
      );
    }

    const existingByClientKey = new Map<string, string>();
    const existingIds = new Set<string>();
    for (const row of (existingRows ?? []) as Array<{
      id: string;
      client_question_key: string | null;
    }>) {
      existingIds.add(row.id);
      if (row.client_question_key) {
        existingByClientKey.set(row.client_question_key, row.id);
      }
    }

    const nextQuestions: ClarificationQuestion[] = [];
    const nextAnswers: Record<string, ClarificationAnswer> = {};
    const upsertRows: Array<Record<string, unknown>> = [];
    const retainedIds = new Set<string>();

    session.questions.forEach((question, index) => {
      const clientKey = question.id;
      const resolvedId = isValidUuid(clientKey)
        ? clientKey
        : (existingByClientKey.get(clientKey) ?? createUuid());

      retainedIds.add(resolvedId);

      nextQuestions.push({
        ...question,
        id: resolvedId,
        projectId,
      });

      const matchingAnswer =
        session.answers[resolvedId] ?? session.answers[clientKey];
      if (matchingAnswer) {
        nextAnswers[resolvedId] = {
          ...matchingAnswer,
          questionId: resolvedId,
        };
      }

      upsertRows.push({
        id: resolvedId,
        project_id: projectId,
        user_id: userId,
        client_question_key: clientKey,
        sort_order: index,
        question_text: question.title,
        why_it_matters: question.whyItMatters,
        category: question.category,
        priority: question.priority,
        answer_type: question.answerType,
        options: question.options ?? null,
        is_required: question.required,
        allow_custom_answer: question.allowCustomAnswer ?? true,
        placeholder: question.placeholder ?? null,
        source_tag: question.sourceTag,
        engine_label: session.engineLabel,
        ai_mode: session.aiMode ?? null,
        ai_model: session.aiModel ?? null,
      });
    });

    const staleIds = Array.from(existingIds).filter(
      (id) => !retainedIds.has(id),
    );
    if (staleIds.length > 0) {
      const { error: deleteStaleError } = await client
        .from('clarification_questions')
        .delete()
        .eq('project_id', projectId)
        .in('id', staleIds);
      if (deleteStaleError) {
        throw new Error(
          `Failed to update clarification questions: ${deleteStaleError.message}`,
        );
      }
    }

    if (upsertRows.length > 0) {
      const { error: upsertErr } = await client
        .from('clarification_questions')
        .upsert(upsertRows, { onConflict: 'id' });
      if (upsertErr) {
        throw new Error(
          `Failed to save clarification questions: ${upsertErr.message}`,
        );
      }
    }

    const answerEntries = Object.values(nextAnswers);
    if (answerEntries.length > 0) {
      const answerPayloads = answerEntries.map((answer) => {
        const question = nextQuestions.find((q) => q.id === answer.questionId);
        const answerStatus = answer.skipped
          ? 'skipped'
          : question && isQuestionAnswered(question, answer)
            ? 'answered'
            : answer.selectedValues.length > 0 ||
                answer.customText.trim().length > 0
              ? 'answered'
              : 'unanswered';
        return {
          question_id: answer.questionId,
          project_id: projectId,
          user_id: userId,
          selected_values: answer.selectedValues,
          custom_text: answer.customText,
          answer_value: {
            selectedValues: answer.selectedValues,
            customText: answer.customText,
          },
          answer_status: answerStatus,
          is_skipped: answer.skipped,
          answered_at: answer.updatedAt,
        };
      });

      const { error: answerUpsertErr } = await client
        .from('clarification_answers')
        .upsert(answerPayloads, { onConflict: 'question_id' });
      if (answerUpsertErr) {
        throw new Error(
          `Failed to save clarification answers: ${answerUpsertErr.message}`,
        );
      }
    }

    if (status) {
      await this.updateProjectStatus(projectId, status);
    }

    return {
      ...session,
      projectId,
      questions: nextQuestions,
      answers: nextAnswers,
    };
  },

  async saveClarificationAnswer(
    projectId: string,
    question: ClarificationQuestion | undefined,
    answer: ClarificationAnswer,
    status?: 'Completed' | 'In Progress' | 'Needs Clarification',
  ): Promise<void> {
    if (!isValidUuid(answer.questionId)) {
      return;
    }

    const client = getSupabaseClient();
    const { userId } = await requireAuthenticatedUser();

    const answerStatus = answer.skipped
      ? 'skipped'
      : question && isQuestionAnswered(question, answer)
        ? 'answered'
        : answer.selectedValues.length > 0 || answer.customText.trim().length > 0
          ? 'answered'
          : 'unanswered';

    const { error } = await client.from('clarification_answers').upsert(
      {
        question_id: answer.questionId,
        project_id: projectId,
        user_id: userId,
        selected_values: answer.selectedValues,
        custom_text: answer.customText,
        answer_value: {
          selectedValues: answer.selectedValues,
          customText: answer.customText,
        },
        answer_status: answerStatus,
        is_skipped: answer.skipped,
        answered_at: answer.updatedAt,
      },
      { onConflict: 'question_id' },
    );

    if (error) {
      throw new Error(`Failed to save clarification answer: ${error.message}`);
    }

    if (status) {
      await this.updateProjectStatus(projectId, status);
    }
  },

  async saveProjectBrief(
    projectId: string,
    generatedBrief: GeneratedProjectBrief,
    updatedProjectFields?: SubmittedProjectBrief,
  ): Promise<void> {
    const client = getSupabaseClient();
    const { userId } = await requireAuthenticatedUser();

    if (updatedProjectFields) {
      const { error: projectUpdateError } = await client
        .from('projects')
        .update({
          project_name: updatedProjectFields.projectName,
          description: updatedProjectFields.description,
          target_audience: updatedProjectFields.targetAudience,
          main_objectives: updatedProjectFields.mainObjectives,
          timeline: updatedProjectFields.timeline,
          expected_features: updatedProjectFields.expectedFeatures,
          status: 'Completed',
        })
        .eq('id', projectId)
        .eq('user_id', userId);

      if (projectUpdateError) {
        throw new Error(
          `Failed to update project overview: ${projectUpdateError.message}`,
        );
      }
    } else {
      await this.updateProjectStatus(projectId, 'Completed');
    }

    const { error } = await client.from('project_briefs').upsert(
      {
        project_id: projectId,
        user_id: userId,
        generator_label: generatedBrief.generatorLabel,
        ai_mode: generatedBrief.aiMode ?? null,
        ai_model: generatedBrief.aiModel ?? null,
        fallback_reason: generatedBrief.fallbackReason ?? null,
        overview: generatedBrief.overview,
        in_scope: generatedBrief.inScope,
        out_of_scope: generatedBrief.outOfScope,
        functional_requirements: generatedBrief.functionalRequirements,
        non_functional_requirements: generatedBrief.nonFunctionalRequirements,
        user_roles: generatedBrief.userRoles,
        features: generatedBrief.features,
        technical_requirements: generatedBrief.technicalRequirements,
        timeline_section: generatedBrief.timelineSection,
        risks_and_open_questions: generatedBrief.risksAndOpenQuestions,
        deliverables: generatedBrief.deliverables,
        brief_content: generatedBrief,
        generated_at: generatedBrief.generatedAt,
      },
      { onConflict: 'project_id' },
    );

    if (error) {
      throw new Error(`Failed to save project brief: ${error.message}`);
    }
  },

  async updateProjectStatus(
    projectId: string,
    status: 'Completed' | 'In Progress' | 'Needs Clarification',
  ): Promise<void> {
    const client = getSupabaseClient();
    const { userId } = await requireAuthenticatedUser();
    const { error } = await client
      .from('projects')
      .update({ status })
      .eq('id', projectId)
      .eq('user_id', userId);

    if (error) {
      throw new Error(`Failed to update project status: ${error.message}`);
    }
  },

  async duplicateFullProject(record: AnalyzedProjectRecord): Promise<void> {
    await this.saveProjectAndAnalysis(record);
    if (record.clarification && record.clarification.questions.length > 0) {
      await this.saveClarificationQuestions(
        record.brief.id,
        record.clarification,
        deriveProjectStatus(record),
      );
    }
    if (record.generatedBrief) {
      await this.saveProjectBrief(record.brief.id, record.generatedBrief);
    }
  },

  async deleteProjectById(projectId: string): Promise<void> {
    const client = getSupabaseClient();
    const { userId } = await requireAuthenticatedUser();

    const { error } = await client
      .from('projects')
      .delete()
      .eq('id', projectId)
      .eq('user_id', userId);

    if (error) {
      throw new Error(`Failed to delete project: ${error.message}`);
    }
  },
};
