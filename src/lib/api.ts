// Central HTTP client for the PaySplit backend. All API calls go through `api`.

// Backend base URL. Defaults to the dev backend; override with VITE_API_BASE_URL.
export const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || 'https://paysplit-be-dev-14573850302.europe-west1.run.app/api/v1'
).replace(/\/+$/, '');

// Local-storage key for the access token.
const TOKEN_KEY = 'paysplit.accessToken';
// Session-storage key for the short-lived setup token used during onboarding.
const SETUP_TOKEN_KEY = 'paysplit.setupToken';
// Custom event dispatched when the server returns 401 on an authenticated request.
export const AUTH_EXPIRED_EVENT = 'paysplit:auth-expired';

// In-memory-safe access to the access token in localStorage.
export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token: string) => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage unavailable */
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage unavailable */
    }
  },
};

// Same as tokenStore but backed by sessionStorage for the setup token.
export const setupTokenStore = {
  get: () => {
    try {
      return sessionStorage.getItem(SETUP_TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token: string) => {
    try {
      sessionStorage.setItem(SETUP_TOKEN_KEY, token);
    } catch {
      /* storage unavailable */
    }
  },
  clear: () => {
    try {
      sessionStorage.removeItem(SETUP_TOKEN_KEY);
    } catch {
      /* storage unavailable */
    }
  },
};

// Error thrown by `api` carrying HTTP status, optional code and raw payload.
export class ApiError extends Error {
  status: number;
  code?: string;
  payload: Record<string, unknown>;

  constructor(message: string, status: number, code?: string, payload: Record<string, unknown> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

type QueryValue = string | number | boolean | undefined | null;

// Options accepted by the `api` request helper.
export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  formData?: FormData;
  token?: string | null;
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
  timeoutMs?: number;
  skipAuth?: boolean;
  raw?: boolean;
}

// Build a full URL from a path and optional query params.
function buildUrl(path: string, query?: Record<string, QueryValue>) {
  const base = path.startsWith('http') ? path : `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
  if (!query) return base;
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  });
  const qs = params.toString();
  return qs ? `${base}${base.includes('?') ? '&' : '?'}${qs}` : base;
}

// Extract a human-readable message from an API error payload.
function extractMessage(payload: unknown, fallback: string): string {
  if (typeof payload === 'string' && payload.trim()) {
    const trimmed = payload.trim();
    if (trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html')) return fallback;
    return trimmed.length > 200 ? fallback : trimmed;
  }
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const msg = obj.message;
    if (Array.isArray(msg)) return msg.map(String).join('. ');
    if (typeof msg === 'string' && msg.trim()) return msg;
    if (typeof obj.error === 'string' && obj.error.trim()) return obj.error;
    if (typeof obj.detail === 'string') return obj.detail;
  }
  return fallback;
}

// Perform an authenticated JSON request and return the parsed response.
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, formData, query, signal, timeoutMs = 30000, skipAuth = false } = options;
  const token = options.token !== undefined ? options.token : tokenStore.get();

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token && !skipAuth) headers.Authorization = `Bearer ${token}`;

  let payload: BodyInit | undefined;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', onAbort);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: payload,
      signal: controller.signal,
      credentials: 'omit',
    });
  } catch (error) {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
    if ((error as Error)?.name === 'AbortError' && signal?.aborted) throw error;
    if ((error as Error)?.name === 'AbortError') {
      throw new ApiError('The request timed out. Check your connection and try again.', 408, 'TIMEOUT');
    }
    throw new ApiError('We could not reach PaySplit. Check your internet connection and try again.', 0, 'NETWORK_ERROR');
  }
  window.clearTimeout(timer);
  signal?.removeEventListener('abort', onAbort);

  const contentType = response.headers.get('content-type') || '';
  let data: unknown = null;
  if (response.status === 204) {
    data = null;
  } else if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null);
  } else {
    data = await response.text().catch(() => '');
  }

  if (!response.ok) {
    const obj = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
    const code = typeof obj.code === 'string' ? obj.code : undefined;
    const message = extractMessage(data, defaultMessageForStatus(response.status));
    if (response.status === 401 && !skipAuth && path !== '/auth/login') {
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    }
    throw new ApiError(message, response.status, code, obj);
  }

  return data as T;
}

// Default error message for a given HTTP status code.
function defaultMessageForStatus(status: number): string {
  if (status === 401) return 'Your session has expired. Sign in again to continue.';
  if (status === 403) return 'You do not have access to this action yet.';
  if (status === 404) return 'We could not find what you were looking for.';
  if (status === 409) return 'That conflicts with something that already exists.';
  if (status === 429) return 'Too many attempts. Wait a moment and try again.';
  if (status >= 500) return 'PaySplit is having a problem right now. Try again shortly.';
  return 'Something went wrong. Try again.';
}

// Extract a message from any thrown error.
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Try again.';
}

// Type guard: is the value an ApiError, optionally with a given code.
export function isApiError(error: unknown, code?: string): error is ApiError {
  return error instanceof ApiError && (code ? error.code === code : true);
}

// Download a file from an authenticated GET endpoint (e.g. CSV statement export).
export async function downloadFromApi(path: string, filename: string, query?: Record<string, QueryValue>) {
  const token = tokenStore.get();
  const response = await fetch(buildUrl(path, query), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      /* ignore */
    }
    if (response.status === 401) window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    throw new ApiError(extractMessage(data, 'We could not download that file. Try again.'), response.status);
  }
  const blob = await response.blob();
  saveBlob(blob, filename);
}

// Trigger a browser download for a Blob.
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
