import { ApiError, buildApiError } from './errors';
import { tokenStore } from './token';

function resolveApiRoot(): string {
  const envValue = import.meta.env.VITE_API_URL;
  const raw = typeof envValue === 'string' && envValue.trim() !== '' ? envValue.trim() : 'http://localhost:8000';
  const withoutTrailingSlash = raw.replace(/\/+$/, '');
  if (withoutTrailingSlash.endsWith('/api/v1')) return withoutTrailingSlash;
  return `${withoutTrailingSlash}/api/v1`;
}

export const API_ROOT = resolveApiRoot();
const DEFAULT_TIMEOUT_MS = 20_000;

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler): () => void {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null;
  };
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  form?: URLSearchParams;
  auth?: boolean;
  timeoutMs?: number;
}

interface RawResult<T> {
  data: T;
  response: Response;
}

async function parseErrorBody(response: Response): Promise<unknown> {
  try {
    const text = await response.text();
    if (!text) return null;
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

async function rawRequest<T>(path: string, options: RequestOptions): Promise<RawResult<T>> {
  const method = options.method ?? 'GET';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = options.auth ? tokenStore.get() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let body: BodyInit | undefined;
  if (options.form) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = options.form.toString();
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  try {
    const response = await fetch(`${API_ROOT}${path}`, {
      method,
      headers,
      body,
      signal: controller.signal,
    });

    if (!response.ok) {
      const payload = await parseErrorBody(response);
      const error = buildApiError(response.status, payload);
      if (response.status === 401 && options.auth) unauthorizedHandler?.();
      throw error;
    }

    let data: unknown = undefined;
    if (response.status !== 204) {
      const text = await response.text();
      if (text) {
        try {
          data = JSON.parse(text) as unknown;
        } catch {
          throw new ApiError(0, 'O servidor devolveu uma resposta inesperada. Tente novamente.');
        }
      }
    }
    return { data: data as T, response };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError(0, 'O servidor demorou para responder. Tente novamente.', {
        rawMessage: 'timeout',
      });
    }
    throw new ApiError(0, 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.', {
      rawMessage: 'network',
    });
  } finally {
    clearTimeout(timeout);
  }
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { data } = await rawRequest<T>(path, options);
  return data;
}

export async function apiRequestWithResponse<T>(
  path: string,
  options: RequestOptions = {},
): Promise<RawResult<T>> {
  return rawRequest<T>(path, options);
}

const inFlightGets = new Map<string, Promise<unknown>>();

function getKey(path: string, auth: boolean): string {
  return `${auth ? `auth:${tokenStore.get() ?? 'anon'}` : 'public'}|${path}`;
}

/** GET com deduplicação de requisições idênticas simultâneas (protege contra efeitos duplicados). */
export function apiGet<T>(path: string, options: { auth?: boolean } = {}): Promise<T> {
  const auth = options.auth ?? false;
  const key = getKey(path, auth);
  const existing = inFlightGets.get(key);
  if (existing) return existing as Promise<T>;

  const promise = apiRequest<T>(path, { method: 'GET', auth })
    .finally(() => {
      inFlightGets.delete(key);
    });
  inFlightGets.set(key, promise);
  return promise;
}

/** GET com cabeçalhos da resposta (para X-Total-Count), também deduplicado. */
export function apiGetWithResponse<T>(
  path: string,
  options: { auth?: boolean } = {},
): Promise<RawResult<T>> {
  const auth = options.auth ?? false;
  const key = getKey(path, auth);
  const existing = inFlightGets.get(key);
  if (existing) return existing as Promise<RawResult<T>>;

  const promise = rawRequest<T>(path, { method: 'GET', auth }).finally(() => {
    inFlightGets.delete(key);
  });
  inFlightGets.set(key, promise);
  return promise;
}

interface SendOptions {
  auth?: boolean;
  timeoutMs?: number;
}

export function apiPost<T>(
  path: string,
  body?: unknown,
  options: SendOptions = {},
): Promise<T> {
  return apiRequest<T>(path, {
    method: 'POST',
    body,
    auth: options.auth ?? true,
    timeoutMs: options.timeoutMs,
  });
}

export function apiPostForm<T>(
  path: string,
  form: URLSearchParams,
  options: SendOptions = {},
): Promise<T> {
  return apiRequest<T>(path, {
    method: 'POST',
    form,
    auth: options.auth ?? false,
    timeoutMs: options.timeoutMs,
  });
}

export function apiPatch<T>(path: string, body: unknown, options: SendOptions = {}): Promise<T> {
  return apiRequest<T>(path, {
    method: 'PATCH',
    body,
    auth: options.auth ?? true,
    timeoutMs: options.timeoutMs,
  });
}

export function apiDelete<T>(path: string, options: SendOptions = {}): Promise<T> {
  return apiRequest<T>(path, {
    method: 'DELETE',
    auth: options.auth ?? true,
    timeoutMs: options.timeoutMs,
  });
}
