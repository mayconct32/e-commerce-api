import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getMe, loginUser, refreshAccessToken, updateUser } from '../api/auth';
import { setUnauthorizedHandler } from '../api/client';
import { ApiError } from '../api/errors';
import { TOKEN_STORAGE_KEY, tokenStore } from '../api/token';
import type { User, UserUpdatePayload } from '../api/types';
import { getTokenExpiry, isUsableAccessToken } from '../utils/jwt';
import { clearStoredPaymentSessions } from '../utils/paymentSession';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous' | 'error';

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  bootstrapError: string | null;
  login: (email: string, password: string) => Promise<User>;
  logout: () => void;
  retryBootstrap: () => Promise<void>;
  updateProfile: (payload: UserUpdatePayload) => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isAuthFailure(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

function readStoredToken(): string | null {
  const stored = tokenStore.get();
  if (!stored) return null;
  if (isUsableAccessToken(stored)) return stored;
  tokenStore.clear();
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(readStoredToken);
  const [status, setStatus] = useState<AuthStatus>(() =>
    token ? 'loading' : 'anonymous',
  );
  const [user, setUser] = useState<User | null>(null);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);

  const clearSession = useCallback(() => {
    tokenStore.clear();
    setToken(null);
    setUser(null);
    setBootstrapError(null);
    setStatus('anonymous');
  }, []);

  const runBootstrap = useCallback(async () => {
    const existing = readStoredToken();
    if (!existing) {
      clearSession();
      return;
    }

    setStatus('loading');
    setBootstrapError(null);
    setToken(existing);
    try {
      const profile = await getMe();
      setUser(profile);
      setStatus('authenticated');
    } catch (error) {
      if (isAuthFailure(error)) {
        clearSession();
        return;
      }
      const message =
        error instanceof ApiError
          ? error.message
          : 'Não foi possível restaurar sua sessão. Tente novamente.';
      setBootstrapError(message);
      setStatus('error');
    }
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    const existing = readStoredToken();
    if (!existing) return;

    getMe()
      .then((profile) => {
        if (!active) return;
        setToken(existing);
        setUser(profile);
        setStatus('authenticated');
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (isAuthFailure(error)) {
          clearSession();
          return;
        }
        const message =
          error instanceof ApiError
            ? error.message
            : 'Não foi possível restaurar sua sessão. Tente novamente.';
        setBootstrapError(message);
        setStatus('error');
      });

    return () => {
      active = false;
    };
  }, [clearSession]);

  useEffect(() => {
    return setUnauthorizedHandler((failedToken) => {
      // Um 401 de requisição antiga (token já renovado/trocado) não pode derrubar a sessão atual.
      if (failedToken !== null && tokenStore.get() !== failedToken) return;
      clearSession();
    });
  }, [clearSession]);

  // Mantém a sessão sincronizada entre abas (login, logout, renovação de token).
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key !== TOKEN_STORAGE_KEY) return;
      const nextToken = event.newValue && event.newValue.length > 0 ? event.newValue : null;
      if (!nextToken) {
        setToken(null);
        setUser(null);
        setBootstrapError(null);
        setStatus('anonymous');
        return;
      }
      if (!isUsableAccessToken(nextToken)) {
        tokenStore.clear();
        setToken(null);
        setUser(null);
        setBootstrapError(null);
        setStatus('anonymous');
        return;
      }
      setToken(nextToken);
      setStatus('loading');
      setBootstrapError(null);
      getMe()
        .then((profile) => {
          if (tokenStore.get() !== nextToken) return;
          setUser(profile);
          setStatus('authenticated');
        })
        .catch((error: unknown) => {
          if (tokenStore.get() !== nextToken) return;
          if (isAuthFailure(error)) {
            tokenStore.clear();
            setToken(null);
            setUser(null);
            setStatus('anonymous');
            return;
          }
          const message =
            error instanceof ApiError
              ? error.message
              : 'Não foi possível restaurar sua sessão. Tente novamente.';
          setBootstrapError(message);
          setStatus('error');
        });
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<User> => {
      const auth = await loginUser(email, password);
      tokenStore.set(auth.access_token);
      setToken(auth.access_token);
      try {
        const profile = await getMe();
        setUser(profile);
        setBootstrapError(null);
        setStatus('authenticated');
        return profile;
      } catch (error) {
        tokenStore.clear();
        setToken(null);
        setUser(null);
        setStatus('anonymous');
        throw error;
      }
    },
    [],
  );

  const updateProfile = useCallback(
    async (payload: UserUpdatePayload): Promise<User> => {
      if (!user) {
        throw new ApiError(401, 'Entre novamente para atualizar seu perfil.');
      }
      const updated = await updateUser(user.id, payload);
      setUser(updated);
      return updated;
    },
    [user],
  );

  const logout = useCallback(() => {
    clearStoredPaymentSessions();
    clearSession();
  }, [clearSession]);

  // Renovação proativa do JWT antes de expirar, sem loop agressivo em 429/queda.
  useEffect(() => {
    if (status !== 'authenticated' || !token) return;

    let cancelled = false;
    let timer: number | undefined;
    let retryTimer: number | undefined;
    let refreshing = false;

    const executeRefresh = async () => {
      if (cancelled || refreshing) return;
      const current = tokenStore.get();
      if (!current) return;
      const currentExpiry = getTokenExpiry(current);
      if (currentExpiry !== null && currentExpiry <= Date.now()) {
        clearSession();
        return;
      }

      refreshing = true;
      try {
        const response = await refreshAccessToken();
        if (cancelled) return;
        if (!response.access_token) {
          clearSession();
          return;
        }
        tokenStore.set(response.access_token);
        setToken(response.access_token);
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          clearSession();
          return;
        }
        const remaining = getTokenExpiry(tokenStore.get() ?? '');
        if (remaining !== null && remaining - Date.now() > 5_000) {
          retryTimer = window.setTimeout(() => {
            void executeRefresh();
          }, 20_000);
        } else {
          clearSession();
        }
      } finally {
        refreshing = false;
      }
    };

    const expiry = getTokenExpiry(token);
    if (expiry !== null) {
      const msUntilExpiry = expiry - Date.now();
      if (msUntilExpiry <= 0) {
        timer = window.setTimeout(() => {
          clearSession();
        }, 0);
        return () => {
          cancelled = true;
          if (timer !== undefined) window.clearTimeout(timer);
        };
      }
      const lead = Math.min(60_000, Math.max(5_000, msUntilExpiry * 0.2));
      const delay = Math.max(1_000, msUntilExpiry - lead);
      timer = window.setTimeout(() => {
        void executeRefresh();
      }, delay);
    }

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
    };
  }, [status, token, clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      token,
      isAuthenticated: status === 'authenticated' && user !== null,
      isAdmin: status === 'authenticated' && user?.role === 'admin',
      bootstrapError,
      login,
      logout,
      retryBootstrap: runBootstrap,
      updateProfile,
    }),
    [status, user, token, bootstrapError, login, logout, runBootstrap, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return context;
}
