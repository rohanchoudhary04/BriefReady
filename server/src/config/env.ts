import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const serverEnvPath = path.resolve(currentDir, '../../.env');
const rootEnvPath = path.resolve(currentDir, '../../../.env');

function parseEnvFile(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) return {};
  try {
    return dotenv.parse(fs.readFileSync(filePath));
  } catch {
    return {};
  }
}

/**
 * Loads server/.env and falls back to root .env without allowing empty values
 * (such as `GEMINI_API_KEY=` from a template copy) to shadow non-empty entries.
 */
function hydrateEnvFiles() {
  const serverVars = parseEnvFile(serverEnvPath);
  const rootVars = parseEnvFile(rootEnvPath);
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
}

hydrateEnvFiles();

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5050),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-3.5-flash-lite'),
  AI_TIMEOUT_MS: z.coerce.number().int().min(2000).max(120000).default(25000),
});

export interface ServerEnv {
  port: number;
  clientOrigin: string;
  geminiApiKey: string;
  geminiModel: string;
  aiTimeoutMs: number;
  isGeminiConfigured: boolean;
}

export function loadEnv(): ServerEnv {
  const parsed = envSchema.parse(process.env);
  const cleanKey = parsed.GEMINI_API_KEY.trim();
  const isGeminiConfigured =
    cleanKey.length > 0 && cleanKey !== 'your_api_key_here';

  return {
    port: parsed.PORT,
    clientOrigin: parsed.CLIENT_ORIGIN,
    geminiApiKey: cleanKey,
    geminiModel: parsed.GEMINI_MODEL,
    aiTimeoutMs: parsed.AI_TIMEOUT_MS,
    isGeminiConfigured,
  };
}

export const env = loadEnv();
