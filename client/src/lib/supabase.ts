import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseConfigState {
  isConfigured: boolean;
  url: string;
  projectHost: string | null;
  publishableKey: string;
  normalizedFromPath: boolean;
  error: string | null;
}

export interface SupabaseConnectionStatus {
  configured: boolean;
  reachable: boolean;
  projectHost: string | null;
  statusCode?: number;
  latencyMs?: number;
  normalizedFromPath?: boolean;
  error?: string;
}

let cachedClient: SupabaseClient | null = null;
let cachedClientKey = '';

/**
 * Validates VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY from import.meta.env.
 * Rejects secret/service-role keys and normalizes accidental path suffixes (e.g. /rest/v1/).
 */
export function getSupabaseConfig(): SupabaseConfigState {
  const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const rawKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();

  if (!rawUrl && !rawKey) {
    return {
      isConfigured: false,
      url: '',
      projectHost: null,
      publishableKey: '',
      normalizedFromPath: false,
      error:
        'Missing VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in client/.env.',
    };
  }

  if (!rawUrl) {
    return {
      isConfigured: false,
      url: '',
      projectHost: null,
      publishableKey: '',
      normalizedFromPath: false,
      error: 'Missing VITE_SUPABASE_URL in client/.env.',
    };
  }

  if (!rawKey) {
    return {
      isConfigured: false,
      url: '',
      projectHost: null,
      publishableKey: '',
      normalizedFromPath: false,
      error: 'Missing VITE_SUPABASE_PUBLISHABLE_KEY in client/.env.',
    };
  }

  if (/^sb_secret_/i.test(rawKey)) {
    return {
      isConfigured: false,
      url: '',
      projectHost: null,
      publishableKey: '',
      normalizedFromPath: false,
      error:
        'Invalid frontend credential: never place a secret/service_role key in VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return {
      isConfigured: false,
      url: '',
      projectHost: null,
      publishableKey: '',
      normalizedFromPath: false,
      error:
        'VITE_SUPABASE_URL must be a valid URL (e.g. https://<project-ref>.supabase.co).',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      isConfigured: false,
      url: '',
      projectHost: null,
      publishableKey: '',
      normalizedFromPath: false,
      error: 'VITE_SUPABASE_URL must use https:// or http://.',
    };
  }

  const normalizedUrl = parsed.origin;
  const normalizedFromPath = parsed.pathname !== '/' && parsed.pathname !== '';

  return {
    isConfigured: true,
    url: normalizedUrl,
    projectHost: parsed.host,
    publishableKey: rawKey,
    normalizedFromPath,
    error: null,
  };
}

export function assertSupabaseConfigured(): {
  url: string;
  publishableKey: string;
  projectHost: string;
  normalizedFromPath: boolean;
} {
  const config = getSupabaseConfig();
  if (!config.isConfigured || !config.projectHost) {
    throw new Error(
      config.error ??
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to client/.env.',
    );
  }
  return {
    url: config.url,
    publishableKey: config.publishableKey,
    projectHost: config.projectHost,
    normalizedFromPath: config.normalizedFromPath,
  };
}

/**
 * Returns the singleton Supabase client, throwing a descriptive configuration error
 * if VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY is missing or invalid.
 */
export function getSupabaseClient(): SupabaseClient {
  const { url, publishableKey } = assertSupabaseConfigured();
  const cacheSignature = `${url}::${publishableKey.slice(0, 12)}`;

  if (!cachedClient || cachedClientKey !== cacheSignature) {
    cachedClient = createClient(url, publishableKey);
    cachedClientKey = cacheSignature;
  }

  return cachedClient;
}

/**
 * Optional pre-initialized Supabase client for non-blocking checks; null when unconfigured
 * so Guest Demo and offline fallback continue working cleanly.
 */
export const supabase: SupabaseClient | null = getSupabaseConfig().isConfigured
  ? getSupabaseClient()
  : null;

/**
 * Safe read-only connection check against Supabase Auth settings endpoint and client initialization.
 * Does not require database tables or user sign-in, and never logs or exposes credentials.
 */
export async function checkSupabaseConnection(
  timeoutMs = 5000,
): Promise<SupabaseConnectionStatus> {
  const config = getSupabaseConfig();
  if (!config.isConfigured) {
    return {
      configured: false,
      reachable: false,
      projectHost: null,
      error: config.error ?? 'Supabase environment variables are missing.',
    };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = performance.now();

  try {
    const client = getSupabaseClient();
    const { error: sessionError } = await client.auth.getSession();
    if (sessionError) {
      return {
        configured: true,
        reachable: false,
        projectHost: config.projectHost,
        normalizedFromPath: config.normalizedFromPath,
        error: sessionError.message,
      };
    }

    const response = await fetch(`${config.url}/auth/v1/settings`, {
      method: 'GET',
      headers: {
        apikey: config.publishableKey,
      },
      signal: controller.signal,
    });

    const latencyMs = Math.round(performance.now() - startedAt);

    if (!response.ok) {
      return {
        configured: true,
        reachable: false,
        projectHost: config.projectHost,
        statusCode: response.status,
        latencyMs,
        normalizedFromPath: config.normalizedFromPath,
        error: `Supabase returned HTTP ${response.status}. Verify VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.`,
      };
    }

    return {
      configured: true,
      reachable: true,
      projectHost: config.projectHost,
      statusCode: response.status,
      latencyMs,
      normalizedFromPath: config.normalizedFromPath,
    };
  } catch (err) {
    const message =
      err instanceof DOMException && err.name === 'AbortError'
        ? `Supabase connection timed out after ${timeoutMs}ms.`
        : 'Unable to reach Supabase project. Check network connectivity and VITE_SUPABASE_URL.';
    return {
      configured: true,
      reachable: false,
      projectHost: config.projectHost,
      normalizedFromPath: config.normalizedFromPath,
      error: message,
    };
  } finally {
    window.clearTimeout(timer);
  }
}
