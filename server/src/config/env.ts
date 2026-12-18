import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const serverEnvPath = path.resolve(currentDir, '../../.env');
const rootEnvPath = path.resolve(currentDir, '../../../.env');
const clientEnvPath = path.resolve(currentDir, '../../../client/.env');

function parseEnvFile(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) return {};
  try {
    return dotenv.parse(fs.readFileSync(filePath));
  } catch {
    return {};
  }
}

function normalizeSupabaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.origin;
  } catch {
    return '';
  }
}

/**
 * Loads server/.env and falls back to root .env without allowing empty values
 * (such as `GEMINI_API_KEY=` from a template copy) to shadow non-empty entries.
 * In monorepo local dev, non-secret Supabase public URL/publishable key may also
 * be hydrated from client/.env when not explicitly set in server/.env.
 */
function hydrateEnvFiles() {
  const serverVars = parseEnvFile(serverEnvPath);
  const rootVars = parseEnvFile(rootEnvPath);
  const clientVars = parseEnvFile(clientEnvPath);
  const allKeys = new Set([
    ...Object.keys(rootVars),
    ...Object.keys(serverVars),
  ]);

  for (const key of allKeys) {
    const existing = process.env[key]?.trim();
    if (existing) continue;

    const fromServer = serverVars[key]?.trim();
    if (fromServer) {
      process.env[key] = fromServer;
      continue;
    }

    const fromRoot = rootVars[key]?.trim();
    if (fromRoot) {
      process.env[key] = fromRoot;
    }
  }

  if (!process.env.SUPABASE_URL?.trim() && clientVars.VITE_SUPABASE_URL?.trim()) {
    process.env.SUPABASE_URL = clientVars.VITE_SUPABASE_URL.trim();
  }
  if (
    !process.env.SUPABASE_PUBLISHABLE_KEY?.trim() &&
    clientVars.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
  ) {
    process.env.SUPABASE_PUBLISHABLE_KEY =
      clientVars.VITE_SUPABASE_PUBLISHABLE_KEY.trim();
  }
}

hydrateEnvFiles();

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5050),
  CLIENT_ORIGIN: z
    .string()
    .optional()
    .transform((val) => val?.trim() || 'http://localhost:5173'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-3.5-flash-lite'),
  AI_TIMEOUT_MS: z.coerce.number().int().min(2000).max(120000).default(25000),
  SUPABASE_URL: z.string().optional().default(''),
  SUPABASE_PUBLISHABLE_KEY: z.string().optional().default(''),
  PORTAL_TOKEN_PEPPER: z.string().optional().default(''),
});

export interface ServerEnv {
  port: number;
  clientOrigin: string;
  geminiApiKey: string;
  geminiModel: string;
  aiTimeoutMs: number;
  isGeminiConfigured: boolean;
  supabaseUrl: string;
  supabasePublishableKey: string;
  isSupabaseConfigured: boolean;
  portalTokenPepper: string;
}

export function loadEnv(): ServerEnv {
  const parsed = envSchema.parse(process.env);
  const cleanKey = parsed.GEMINI_API_KEY.trim();
  const isGeminiConfigured =
    cleanKey.length > 0 && cleanKey !== 'your_api_key_here';

  const supabaseUrl = normalizeSupabaseUrl(parsed.SUPABASE_URL);
  const cleanSupabasePubKey = parsed.SUPABASE_PUBLISHABLE_KEY.trim();
  const safePublishableKey = /^sb_secret_/i.test(cleanSupabasePubKey)
    ? ''
    : cleanSupabasePubKey;
  const isSupabaseConfigured =
    supabaseUrl.length > 0 && safePublishableKey.length > 0;

  return {
    port: parsed.PORT,
    clientOrigin: parsed.CLIENT_ORIGIN,
    geminiApiKey: cleanKey,
    geminiModel: parsed.GEMINI_MODEL,
    aiTimeoutMs: parsed.AI_TIMEOUT_MS,
    isGeminiConfigured,
    supabaseUrl,
    supabasePublishableKey: safePublishableKey,
    isSupabaseConfigured,
    portalTokenPepper: parsed.PORTAL_TOKEN_PEPPER.trim(),
  };
}

export const env = loadEnv();
