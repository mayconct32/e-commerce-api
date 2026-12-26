export const TOKEN_STORAGE_KEY = 'emporio.token.v1';

export const tokenStore = {
  get(): string | null {
    try {
      const value = window.localStorage.getItem(TOKEN_STORAGE_KEY);
      return value && value.length > 0 ? value : null;
    } catch {
      return null;
    }
  },
  set(token: string): void {
    try {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } catch {
      // Sem persistência disponível; a sessão continua apenas em memória.
    }
  },
  clear(): void {
    try {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Nada a limpar.
    }
  },
};
