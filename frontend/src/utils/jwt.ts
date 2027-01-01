const BASE64URL_SEGMENT = /^[A-Za-z0-9_-]+$/;

/** Decodifica o `exp` (em milissegundos) de um JWT sem validar assinatura. */
export function getTokenExpiry(token: string): number | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  if (!parts.every((part) => BASE64URL_SEGMENT.test(part))) return null;
  const payload = parts[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const decoded = window.atob(padded);
    const parsed = JSON.parse(decoded) as { exp?: unknown };
    if (typeof parsed.exp !== 'number' || !Number.isFinite(parsed.exp)) return null;
    return parsed.exp * 1000;
  } catch {
    return null;
  }
}

/** Confere formato e expiração do JWT antes de guardá-lo ou usá-lo na sessão. */
export function isUsableAccessToken(token: string, now = Date.now()): boolean {
  if (typeof token !== 'string' || token.trim() !== token || token === '') return false;
  const expiry = getTokenExpiry(token);
  return expiry !== null && expiry > now;
}
