import { GoogleGenAI } from '@google/genai';
import type { z } from 'zod';
import { env } from '../config/env.js';

export type AiErrorCode =
  | 'GEMINI_NOT_CONFIGURED'
  | 'GEMINI_TIMEOUT'
  | 'GEMINI_RATE_LIMITED'
  | 'GEMINI_INVALID_RESPONSE'
  | 'GEMINI_UPSTREAM_ERROR';

const FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-flash-latest'] as const;

export class AiServiceError extends Error {
  readonly code: AiErrorCode;
  readonly statusCode: number;

  constructor(code: AiErrorCode, message: string, statusCode = 503) {
    super(message);
    this.name = 'AiServiceError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function extractJsonString(rawText: string): string {
  const trimmed = rawText.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

export interface GeminiRunner {
  generateJson<T>(prompt: string, schema: z.ZodType<T>): Promise<T>;
  getResolvedModel?(): string;
}

export interface GeminiRunnerOptions {
  isConfigured?: boolean;
  apiKey?: string;
  model?: string;
  timeoutMs?: number;
}

function getErrorStatus(err: unknown): number | undefined {
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const status = (err as { status?: unknown }).status;
    return typeof status === 'number' ? status : undefined;
  }
  return undefined;
}

function isModelNotFoundError(err: unknown): boolean {
  const status = getErrorStatus(err);
  if (status === 404) return true;
  const msg = err instanceof Error ? err.message : '';
  return /NOT_FOUND|no longer available/i.test(msg);
}

function isRateLimitError(err: unknown): boolean {
  const status = getErrorStatus(err);
  if (status === 429) return true;
  const msg = err instanceof Error ? err.message : '';
  return /RESOURCE_EXHAUSTED|rate limit|quota/i.test(msg);
}

export function createGeminiRunner(options?: GeminiRunnerOptions): GeminiRunner {
  let resolvedModel = options?.model ?? env.geminiModel;

  return {
    getResolvedModel() {
      return resolvedModel;
    },

    async generateJson<T>(prompt: string, schema: z.ZodType<T>): Promise<T> {
      const isConfigured = options?.isConfigured ?? env.isGeminiConfigured;
      const apiKey = options?.apiKey ?? env.geminiApiKey;
      const primaryModel = options?.model ?? env.geminiModel;
      const timeoutMs = options?.timeoutMs ?? env.aiTimeoutMs;

      if (!isConfigured || !apiKey) {
        throw new AiServiceError(
          'GEMINI_NOT_CONFIGURED',
          'GEMINI_API_KEY is not configured on the backend server.',
          503,
        );
      }

      const ai = new GoogleGenAI({ apiKey });
      const candidateModels = Array.from(
        new Set([primaryModel, ...FALLBACK_MODELS]),
      );

      let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutHandle = setTimeout(() => {
          reject(
            new AiServiceError(
              'GEMINI_TIMEOUT',
              `Gemini request timed out after ${timeoutMs}ms.`,
              504,
            ),
          );
        }, timeoutMs);
      });

      let rawText = '';
      try {
        let lastError: unknown;
        for (let idx = 0; idx < candidateModels.length; idx += 1) {
          const modelName = candidateModels[idx];
          try {
            const response = await Promise.race([
              ai.models.generateContent({
                model: modelName,
                contents: prompt,
                config: {
                  responseMimeType: 'application/json',
                  temperature: 0.2,
                },
              }),
              timeoutPromise,
            ]);
            resolvedModel = modelName;
            rawText = response.text ?? '';
            lastError = undefined;
            break;
          } catch (err) {
            if (err instanceof AiServiceError) {
              throw err;
            }
            lastError = err;
            const hasMoreModels = idx < candidateModels.length - 1;
            if (hasMoreModels && isModelNotFoundError(err)) {
              continue;
            }
            if (isRateLimitError(err)) {
              throw new AiServiceError(
                'GEMINI_RATE_LIMITED',
                'Google Gemini rate limit reached. Falling back to demo engine.',
                429,
              );
            }
            throw new AiServiceError(
              'GEMINI_UPSTREAM_ERROR',
              'Unable to reach Google Gemini API. Falling back to demo engine.',
              503,
            );
          }
        }

        if (lastError) {
          throw new AiServiceError(
            'GEMINI_UPSTREAM_ERROR',
            'Unable to reach Google Gemini API. Falling back to demo engine.',
            503,
          );
        }
      } finally {
        if (timeoutHandle) clearTimeout(timeoutHandle);
      }

      if (!rawText.trim()) {
        throw new AiServiceError(
          'GEMINI_INVALID_RESPONSE',
          'Gemini returned an empty response.',
          502,
        );
      }

      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(extractJsonString(rawText));
      } catch {
        throw new AiServiceError(
          'GEMINI_INVALID_RESPONSE',
          'Gemini returned malformed JSON that failed parsing.',
          502,
        );
      }

      const validated = schema.safeParse(parsedJson);
      if (!validated.success) {
        throw new AiServiceError(
          'GEMINI_INVALID_RESPONSE',
          'Gemini response did not match the expected BriefReady schema.',
          502,
        );
      }

      return validated.data;
    },
  };
}
