import { env } from '../config/env.js';
import {
  geminiAnalysisOutputSchema,
  geminiBriefOutputSchema,
  geminiExtractMessageOutputSchema,
  geminiQuestionsOutputSchema,
  type AnalyzeRequestInput,
  type ExtractMessageRequestInput,
  type GenerateBriefRequestInput,
  type QuestionsRequestInput,
} from '../schemas/ai.schemas.js';
import {
  buildAnalyzePrompt,
  buildExtractMessagePrompt,
  buildGenerateBriefPrompt,
  buildQuestionsPrompt,
} from './aiPrompts.js';
import {
  enforceAnalysisEvidence,
  enforceBriefGuardrails,
  enforceExtractionEvidence,
} from './evidenceGuardrails.js';
import { createGeminiRunner, type GeminiRunner } from './geminiClient.js';

export function createAiService(runner: GeminiRunner = createGeminiRunner()) {
  return {
    async extractClientMessage(input: ExtractMessageRequestInput) {
      const rawResult = await runner.generateJson(
        buildExtractMessagePrompt(input),
        geminiExtractMessageOutputSchema,
      );
      const result = enforceExtractionEvidence(rawResult, input.rawMessage);

      const projectId = input.projectId ?? `brief-${Date.now()}`;

      return {
        mode: 'gemini' as const,
        model: runner.getResolvedModel?.() ?? env.geminiModel,
        data: {
          ...result,
          projectId,
          rawMessage: input.rawMessage,
          optionalProjectName: input.optionalProjectName,
          engineLabel: 'Gemini AI' as const,
          extractedAt: new Date().toISOString(),
        },
      };
    },

    async analyzeProject(brief: AnalyzeRequestInput) {
      const rawResult = await runner.generateJson(
        buildAnalyzePrompt(brief),
        geminiAnalysisOutputSchema,
      );
      const result = enforceAnalysisEvidence(rawResult, brief);

      return {
        mode: 'gemini' as const,
        model: runner.getResolvedModel?.() ?? env.geminiModel,
        data: {
          ...result,
          projectId: brief.id ?? `brief-${Date.now()}`,
          engineLabel: 'Gemini AI' as const,
          analyzedAt: new Date().toISOString(),
        },
      };
    },

    async generateQuestions(input: QuestionsRequestInput) {
      const result = await runner.generateJson(
        buildQuestionsPrompt(input),
        geminiQuestionsOutputSchema,
      );

      const projectId = input.brief.id ?? `brief-${Date.now()}`;
      const now = new Date().toISOString();

      return {
        mode: 'gemini' as const,
        model: runner.getResolvedModel?.() ?? env.geminiModel,
        data: {
          projectId,
          engineLabel: 'Gemini AI' as const,
          generatedAt: now,
          updatedAt: now,
          questions: result.questions.map((q) => ({
            ...q,
            projectId,
          })),
        },
      };
    },

    async generateBrief(input: GenerateBriefRequestInput) {
      const rawResult = await runner.generateJson(
        buildGenerateBriefPrompt(input),
        geminiBriefOutputSchema,
      );
      const result = enforceBriefGuardrails(rawResult, input);

      const projectId = input.brief.id ?? `brief-${Date.now()}`;
      const now = new Date().toISOString();
      const generatedDate = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(now));

      return {
        mode: 'gemini' as const,
        model: runner.getResolvedModel?.() ?? env.geminiModel,
        data: {
          projectId,
          generatorLabel: 'Gemini AI' as const,
          generatedAt: now,
          updatedAt: now,
          overview: {
            projectName: input.brief.projectName,
            category: input.brief.category,
            description: input.brief.description,
            targetAudience: input.brief.targetAudience,
            mainObjectives: input.brief.mainObjectives,
            timeline: input.brief.timeline,
            generatedDate,
          },
          ...result,
        },
      };
    },
  };
}

export const aiService = createAiService();
