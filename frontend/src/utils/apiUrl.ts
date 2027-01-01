const DEFAULT_API_ORIGIN = 'http://localhost:8000';

function normalizedApiValue(envValue: unknown): string {
  return typeof envValue === 'string' && envValue.trim() !== ''
    ? envValue.trim()
    : DEFAULT_API_ORIGIN;
}

function parseApiUrl(envValue: unknown, fallbackOrigin: string): URL {
  const raw = normalizedApiValue(envValue);
  let parsed: URL;

  try {
    if (raw.startsWith('/') && !raw.startsWith('//')) {
      parsed = new URL(raw, fallbackOrigin);
    } else {
      parsed = new URL(raw);
    }
  } catch {
    throw new Error('VITE_API_URL inválida.');
  }

  if (
    (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
    parsed.username !== '' ||
    parsed.password !== '' ||
    parsed.search !== '' ||
    parsed.hash !== ''
  ) {
    throw new Error('VITE_API_URL inválida.');
  }

  return parsed;
}

export function resolveApiRoot(
  envValue: unknown,
  fallbackOrigin = DEFAULT_API_ORIGIN,
): string {
  const parsed = parseApiUrl(envValue, fallbackOrigin);
  const withoutTrailingSlash = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
  if (withoutTrailingSlash.endsWith('/api/v1')) return withoutTrailingSlash;
  return `${withoutTrailingSlash}/api/v1`;
}

export function apiOriginForCsp(
  envValue: unknown,
  fallbackOrigin = DEFAULT_API_ORIGIN,
): string {
  const raw = normalizedApiValue(envValue);
  if (raw.startsWith('/') && !raw.startsWith('//')) return "'self'";
  return new URL(resolveApiRoot(raw, fallbackOrigin)).origin;
}
