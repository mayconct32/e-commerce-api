function hasControlChar(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || (code >= 0x7f && code <= 0x9f)) return true;
  }
  return false;
}

/**
 * Retorna apenas caminhos internos seguros para redirecionamento pós-login.
 * Evita open redirect e entradas com barras duplas, barra invertida ou escapes.
 */
export function getSafeRedirect(value: string | null | undefined, fallback = '/'): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback;
  if (hasControlChar(trimmed)) return fallback;
  if (trimmed.includes('\\')) return fallback;

  const pathOnly = trimmed.split(/[?#]/, 1)[0] ?? '';
  let decoded = pathOnly;
  for (let round = 0; round < 2; round += 1) {
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    } catch {
      return fallback;
    }
  }
  if (!decoded.startsWith('/') || decoded.startsWith('//') || decoded.includes('\\')) {
    return fallback;
  }
  if (hasControlChar(decoded)) return fallback;
  if (decoded.split('/').some((segment) => segment === '.' || segment === '..')) {
    return fallback;
  }
  return trimmed;
}

export function buildLoginUrl(redirectTo: string): string {
  return `/login?redirect=${encodeURIComponent(getSafeRedirect(redirectTo, '/'))}`;
}

export function buildRegisterUrl(redirectTo: string): string {
  return `/cadastro?redirect=${encodeURIComponent(getSafeRedirect(redirectTo, '/'))}`;
}
