const rawApiBase = (import.meta.env.VITE_API_URL as string | undefined) ?? '';

function normalizeApiBaseOrigin(raw: string): string {
  let cleaned = raw
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api$/i, '');

  if (!cleaned) return '';

  // Support host-only values like "briefready-oihw.onrender.com" safely
  if (!/^https?:\/\//i.test(cleaned) && !cleaned.startsWith('/')) {
    const isLocalHost = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(cleaned);
    cleaned = `${isLocalHost ? 'http' : 'https'}://${cleaned}`;
  }

  // Upgrade http:// remote backend URLs to https:// on HTTPS pages to prevent mixed-content blocks
  if (
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    /^http:\/\//i.test(cleaned) &&
    !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(cleaned)
  ) {
    cleaned = cleaned.replace(/^http:\/\//i, 'https://');
  }

  return cleaned;
}

/**
 * Normalized backend base URL (empty in local dev so Vite's /api proxy is used;
 * set to the deployed Render URL via VITE_API_URL in production).
 */
export const API_BASE_ORIGIN = normalizeApiBaseOrigin(rawApiBase);

export function resolveApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return API_BASE_ORIGIN ? `${API_BASE_ORIGIN}${normalizedPath}` : normalizedPath;
}
