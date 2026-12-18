import { GoogleGenAI } from '@google/genai';
import type { z } from 'zod';
import { env } from '../config/env.js';

export type AiErrorCode =
  | 'GEMINI_NOT_CONFIGURED'
  | 'GEMINI_TIMEOUT'
  | 'GEMINI_RATE_LIMITED'
  | 'GEMINI_INVALID_RESPONSE'
  | 'GEMINI_UPSTREAM_ERROR';

const FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
] as const;

function sanitizeUpstreamMessage(raw: string): string {
  return raw
    .replace(/AIza[0-9A-Za-z_-]{15,}/g, '[REDACTED_KEY]')
    .replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED]')
    .slice(0, 240);
}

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

/**
 * Strips trailing commas outside string literals so minor LLM JSON formatting
 * slips (such as trailing commas before `}` or `]`) can be parsed safely.
 */
function stripTrailingCommasOutsideStrings(input: string): string {
  let result = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (inString) {
      result += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      result += ch;
      continue;
    }

    if (ch === ',') {
      let j = i + 1;
      while (j < input.length && /\s/.test(input[j] ?? '')) {
        j += 1;
      }
      const next = input[j];
      if (next === '}' || next === ']') {
        continue;
      }
    }

    result += ch;
  }

  return result;
}

/**
 * Scans text for balanced top-level JSON objects (`{...}`) or arrays (`[...]`),
 * respecting string literals and escape sequences so braces inside prose or
 * string values do not break extraction.
 */
function extractBalancedJsonSegments(text: string): string[] {
  const segments: string[] = [];
  let startIndex = -1;
  const stack: string[] = [];
  let inString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      if (stack.length > 0) {
        inString = true;
      }
      continue;
    }

    if (ch === '{' || ch === '[') {
      if (stack.length === 0) {
        startIndex = i;
      }
      stack.push(ch === '{' ? '}' : ']');
      continue;
    }

    if (ch === '}' || ch === ']') {
      if (stack.length === 0) continue;
      const expected = stack[stack.length - 1];
      if (ch === expected) {
        stack.pop();
        if (stack.length === 0 && startIndex !== -1) {
          segments.push(text.slice(startIndex, i + 1).trim());
          startIndex = -1;
        }
      } else {
        stack.length = 0;
        startIndex = -1;
      }
    }
  }

  return segments;
}

function collectJsonCandidates(rawText: string): string[] {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim();
  const candidates: string[] = [];
  const seen = new Set<string>();

  const pushCandidate = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    candidates.push(trimmed);
  };

  if (cleaned.startsWith('{') || cleaned.startsWith('[')) {
    pushCandidate(cleaned);
  }

  const fenceRegex = /```(?:json)?\s*([\s\S]*?)\s*```/gi;
  let fenceMatch: RegExpExecArray | null;
  while ((fenceMatch = fenceRegex.exec(cleaned)) !== null) {
    const inner = fenceMatch[1];
    if (inner) {
      pushCandidate(inner);
      for (const seg of extractBalancedJsonSegments(inner)) {
        pushCandidate(seg);
      }
    }
  }

  for (const seg of extractBalancedJsonSegments(cleaned)) {
    pushCandidate(seg);
  }

  if (candidates.length === 0) {
    pushCandidate(cleaned);
  }

  return candidates;
}

export function extractJsonString(rawText: string): string {
  const candidates = collectJsonCandidates(rawText);
  for (const candidate of candidates) {
    try {
      JSON.parse(candidate);
      return candidate;
    } catch {
      const noTrailing = stripTrailingCommasOutsideStrings(candidate);
      try {
        JSON.parse(noTrailing);
        return noTrailing;
      } catch {
        // Continue checking remaining candidates
      }
    }
  }
  return candidates[0] ?? rawText.trim();
}

export function parseJsonFromAiText(
  rawText: string,
): { ok: true; data: unknown } | { ok: false; error: string } {
  const candidates = collectJsonCandidates(rawText);
  let lastParseError = 'No JSON object found in model output.';

  for (const candidate of candidates) {
    try {
      return { ok: true, data: JSON.parse(candidate) };
    } catch (err) {
      lastParseError =
        err instanceof Error ? err.message : 'Invalid JSON syntax.';
    }

    const sanitized = stripTrailingCommasOutsideStrings(candidate);
    if (sanitized !== candidate) {
      try {
        return { ok: true, data: JSON.parse(sanitized) };
      } catch (err) {
        lastParseError =
          err instanceof Error ? err.message : 'Invalid JSON syntax.';
      }
    }
  }

  return { ok: false, error: lastParseError };
}

export function buildJsonRepairPrompt(
  originalPrompt: string,
  invalidResponse: string,
  failureReason: string,
): string {
  const snippet = invalidResponse.trim().slice(0, 6000);
  return `Your previous response could not be parsed or validated against the required JSON schema.

FAILURE REASON:
${failureReason}

PREVIOUS INVALID RESPONSE:
"""
${snippet}
"""

Fix the previous response and output STRICTLY ONE valid RFC 8259 JSON object matching the exact schema requested below.
RULES FOR REPAIR:
- Return ONLY raw JSON starting with { and ending with }.
- Do NOT include markdown code fences (\`\`\`json), explanations, apologies, or trailing commas.
- Escape all double quotes and newlines inside string values properly.
- Ensure every required field, enum value, boolean, and nested array matches the schema.

ORIGINAL INSTRUCTIONS & SCHEMA:
${originalPrompt}`;
}

export interface GeminiRunner {
  generateJson<T>(
    prompt: string,
    schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  ): Promise<T>;
  getResolvedModel?(): string;
}

export interface GeminiRunnerOptions {
  isConfigured?: boolean;
  apiKey?: string;
  model?: string;
  timeoutMs?: number;
  generateRawText?: (prompt: string, modelName: string) => Promise<string>;
}

function getErrorStatus(err: unknown): number | undefined {
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const status = (err as { status?: unknown }).status;
    return typeof status === 'number' ? status : undefined;
  }
  return undefined;
}

function isRetryableModelFallbackError(err: unknown): boolean {
  const status = getErrorStatus(err);
  if (status === 404 || status === 500 || status === 503) return true;
  const msg = err instanceof Error ? err.message : '';
  return /NOT_FOUND|no longer available|UNAVAILABLE|high demand|overloaded/i.test(
    msg,
  );
}

function isAuthOrKeyError(err: unknown): boolean {
  const status = getErrorStatus(err);
  if (status === 401 || status === 403) return true;
  const msg = err instanceof Error ? err.message : '';
  return /API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(msg);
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

    async generateJson<T>(
      prompt: string,
      schema: z.ZodType<T, z.ZodTypeDef, unknown>,
    ): Promise<T> {
      const isConfigured = options?.isConfigured ?? env.isGeminiConfigured;
      const apiKey = options?.apiKey ?? env.geminiApiKey;
      const primaryModel = options?.model ?? env.geminiModel;
      const timeoutMs = options?.timeoutMs ?? env.aiTimeoutMs;
      const customGenerator = options?.generateRawText;

      if (!customGenerator && (!isConfigured || !apiKey)) {
        throw new AiServiceError(
          'GEMINI_NOT_CONFIGURED',
          'GEMINI_API_KEY is not configured on the backend server.',
          503,
        );
      }

      const ai = customGenerator ? null : new GoogleGenAI({ apiKey });
      const candidateModels = Array.from(
        new Set([primaryModel, ...FALLBACK_MODELS]),
      );

      const requestRawText = async (targetPrompt: string): Promise<string> => {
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

        try {
          let lastError: unknown;
          for (let idx = 0; idx < candidateModels.length; idx += 1) {
            const modelName = candidateModels[idx];
            try {
              const raw = await Promise.race([
                customGenerator
                  ? customGenerator(targetPrompt, modelName)
                  : ai!.models
                      .generateContent({
                        model: modelName,
                        contents: targetPrompt,
                        config: {
                          systemInstruction:
                            'You are a strict JSON API. Return only valid RFC 8259 JSON matching the requested schema, with no markdown fences and no surrounding text.',
                          responseMimeType: 'application/json',
                          temperature: 0.2,
                          maxOutputTokens: 4096,
                        },
                      })
                      .then((response) => response.text ?? ''),
                timeoutPromise,
              ]);
              resolvedModel = modelName;
              return raw;
            } catch (err) {
              if (err instanceof AiServiceError) {
                throw err;
              }
              lastError = err;
              const errStatus = getErrorStatus(err);
              const errMsg = sanitizeUpstreamMessage(
                err instanceof Error ? err.message : String(err),
              );
              console.warn(
                `[BriefReady Gemini] Model "${modelName}" failed (status=${errStatus ?? 'unknown'}): ${errMsg}`,
              );

              if (isAuthOrKeyError(err)) {
                throw new AiServiceError(
                  'GEMINI_UPSTREAM_ERROR',
                  'Google Gemini API key was rejected by Google AI. Verify GEMINI_API_KEY in backend environment variables.',
                  503,
                );
              }
              const hasMoreModels = idx < candidateModels.length - 1;
              if (hasMoreModels && isRetryableModelFallbackError(err)) {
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

          if (lastError && isRateLimitError(lastError)) {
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
        } finally {
          if (timeoutHandle) clearTimeout(timeoutHandle);
        }
      };

      const validateRawOutput = (
        rawText: string,
      ):
        | { ok: true; data: T }
        | { ok: false; kind: 'empty' | 'json' | 'schema'; message: string } => {
        if (!rawText.trim()) {
          return {
            ok: false,
            kind: 'empty',
            message: 'Gemini returned an empty response.',
          };
        }

        const parsed = parseJsonFromAiText(rawText);
        if (!parsed.ok) {
          return {
            ok: false,
            kind: 'json',
            message: `Gemini returned malformed JSON that failed parsing (${parsed.error}).`,
          };
        }

        const validated = schema.safeParse(parsed.data);
        if (!validated.success) {
          const issueSummary = validated.error.issues
            .slice(0, 3)
            .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
            .join('; ');
          return {
            ok: false,
            kind: 'schema',
            message: `Gemini JSON did not match the expected BriefReady schema (${issueSummary}).`,
          };
        }

        return { ok: true, data: validated.data };
      };

      const firstRawText = await requestRawText(prompt);
      const firstResult = validateRawOutput(firstRawText);
      if (firstResult.ok) {
        return firstResult.data;
      }

      // Single controlled retry when Gemini returns empty, malformed JSON, or schema-invalid JSON
      const repairPrompt = buildJsonRepairPrompt(
        prompt,
        firstRawText,
        firstResult.message,
      );
      const retryRawText = await requestRawText(repairPrompt);
      const retryResult = validateRawOutput(retryRawText);
      if (retryResult.ok) {
        return retryResult.data;
      }

      throw new AiServiceError(
        'GEMINI_INVALID_RESPONSE',
        retryResult.message,
        502,
      );
    },
  };
}
