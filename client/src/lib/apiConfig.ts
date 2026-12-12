const rawApiBase = (import.meta.env.VITE_API_URL as string | undefined) ?? '';

/**
 * Normalized backend base URL (empty in local dev so Vite's /api proxy is used;
 * set to the deployed Render URL via VITE_API_URL in production).
 */
export const API_BASE_ORIGIN = rawApiBase
  .trim()
  .replace(/^['"]|['"]$/g, '')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '');

export function resolveApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return API_BASE_ORIGIN ? `${API_BASE_ORIGIN}${normalizedPath}` : normalizedPath;
}
