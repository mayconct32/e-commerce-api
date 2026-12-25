const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function normalizeEmail(value: string): string {
  return value.trim();
}

export function validateFullName(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return 'Informe seu nome completo.';
  if (trimmed.length < 3) return 'Use pelo menos 3 caracteres.';
  if (trimmed.length > 100) return 'Use no máximo 100 caracteres.';
  return null;
}

export function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return 'Informe seu e-mail.';
  if (!isValidEmail(trimmed)) return 'Informe um e-mail válido.';
  return null;
}

export function validatePassword(value: string): string | null {
  if (value.length === 0) return 'Informe uma senha.';
  if (value.length < 8) return 'Use pelo menos 8 caracteres.';
  if (value.length > 64) return 'Use no máximo 64 caracteres.';
  return null;
}

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName.trim();
}
