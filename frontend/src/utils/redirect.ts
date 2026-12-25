/**
 * Retorna apenas caminhos internos seguros para redirecionamento pós-login.
 * Evita open redirect e entradas com barras duplas ou barra invertida.
 */
export function getSafeRedirect(value: string | null | undefined, fallback = '/'): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith('/')) return fallback;
  if (trimmed.startsWith('//')) return fallback;
  if (trimmed.includes('\\')) return fallback;
  for (let index = 0; index < trimmed.length; index += 1) {
    if (trimmed.charCodeAt(index) < 0x20) return fallback;
  }
  return trimmed;
}

export function buildLoginUrl(redirectTo: string): string {
  return `/login?redirect=${encodeURIComponent(getSafeRedirect(redirectTo, '/'))}`;
}

export function buildRegisterUrl(redirectTo: string): string {
  return `/cadastro?redirect=${encodeURIComponent(getSafeRedirect(redirectTo, '/'))}`;
}
