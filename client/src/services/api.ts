import { resolveApiUrl } from '@/lib/apiConfig';

const API_BASE_URL = '/api/v1';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(resolveApiUrl(`${API_BASE_URL}${endpoint}`), {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const message = await response.text().catch(() => 'Request failed');
    throw new ApiError(message || 'Request failed', response.status);
  }

  return (await response.json()) as T;
}
