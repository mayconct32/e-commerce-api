import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { apiGet } from '../api/client';
import { TOKEN_STORAGE_KEY, tokenStore } from '../api/token';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { getStoredPaymentSession, savePaymentSession } from '../utils/paymentSession';
import {
  errorResponse,
  headerValue,
  jsonResponse,
  makeToken,
  makeUser,
  mockFetch,
  requestBody,
} from './fixtures';

function AuthProbe() {
  const auth = useAuth();
  return (
    <div>
      <p data-testid="status">{auth.status}</p>
      <p data-testid="user">{auth.user?.full_name ?? 'sem usuário'}</p>
      <p data-testid="admin">{String(auth.isAdmin)}</p>
      <p data-testid="token">{auth.token ?? 'sem token'}</p>
      <p data-testid="bootstrap-error">{auth.bootstrapError ?? ''}</p>
      <button type="button" onClick={() => void auth.login('ana@example.com', 'segredo123').catch(() => undefined)}>
        entrar
      </button>
      <button
        type="button"
        onClick={() =>
          void auth.updateProfile({ full_name: 'Ana Atualizada' }).catch(() => undefined)
        }
      >
        atualizar perfil
      </button>
      <button type="button" onClick={auth.logout}>
        sair
      </button>
      <button
        type="button"
        onClick={() => {
          void apiGet('/orders', { auth: true }).catch(() => undefined);
        }}
      >
        consultar protegido
      </button>
      <button type="button" onClick={() => void auth.retryBootstrap()}>
        tentar bootstrap
      </button>
    </div>
  );
}

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

function renderGuard(initialEntry: string, requireAdmin = false) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <LocationProbe />
        <Routes>
          <Route path="/login" element={<div>TELA DE LOGIN</div>} />
          <Route path="/" element={<div>TELA INICIAL</div>} />
          <Route path="/catalogo" element={<div>CATÁLOGO</div>} />
          <Route element={<ProtectedRoute requireAdmin={requireAdmin} />}>
            <Route path="/conta" element={<div>TELA DE CONTA</div>} />
            <Route path="/admin/produtos" element={<div>TELA ADMIN</div>} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('AuthContext', () => {
  it('restaura sessão com token salvo e consulta /users/me', async () => {
    const token = makeToken();
    tokenStore.set(token);
    const fetchSpy = mockFetch(() => jsonResponse(makeUser({ role: 'admin' })));

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    expect(screen.getByTestId('status')).toHaveTextContent('loading');
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'));
    expect(screen.getByTestId('user')).toHaveTextContent('Ana Aventureira');
    expect(screen.getByTestId('admin')).toHaveTextContent('true');
    expect(screen.getByTestId('token')).toHaveTextContent(token);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(headerValue(fetchSpy.mock.calls[0]![1], 'Authorization')).toBe(`Bearer ${token}`);
  });

  it('descarta token rejeitado com 401 e fica anônimo', async () => {
    tokenStore.set(makeToken());
    mockFetch(() => errorResponse(401, 'invalid or expired token'));

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'));
    expect(tokenStore.get()).toBeNull();
    expect(screen.getByTestId('user')).toHaveTextContent('sem usuário');
  });

  it('expõe erro de bootstrap e recupera no retry', async () => {
    tokenStore.set(makeToken());
    let attempts = 0;
    mockFetch(() => {
      attempts += 1;
      return attempts === 1 ? errorResponse(500, 'falha interna') : jsonResponse(makeUser());
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('error'));
    expect(screen.getByTestId('bootstrap-error')).toHaveTextContent('problema inesperado');

    await userEvent.click(screen.getByRole('button', { name: 'tentar bootstrap' }));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'));
    expect(screen.getByTestId('bootstrap-error')).toBeEmptyDOMElement();
    expect(attempts).toBe(2);
  });

  it('faz login, atualiza perfil e encerra sessão', async () => {
    const token = makeToken();
    const original = makeUser();
    let meCalls = 0;
    const fetchSpy = mockFetch((url, init) => {
      if (url.endsWith('/users/auth/token')) {
        return jsonResponse({ access_token: token, token_type: 'bearer' });
      }
      if (url.endsWith('/users/1') && init?.method === 'PATCH') {
        return jsonResponse({ ...original, full_name: 'Ana Atualizada' });
      }
      meCalls += 1;
      return jsonResponse(original);
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    expect(screen.getByTestId('status')).toHaveTextContent('anonymous');
    await userEvent.click(screen.getByRole('button', { name: 'entrar' }));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'));
    expect(screen.getByTestId('token')).toHaveTextContent(token);
    expect(tokenStore.get()).toBe(token);
    expect(meCalls).toBe(1);
    expect(fetchSpy.mock.calls[0]![0]).toMatch(/\/users\/auth\/token$/);
    expect(fetchSpy.mock.calls[1]![0]).toMatch(/\/users\/me$/);

    await userEvent.click(screen.getByRole('button', { name: 'atualizar perfil' }));
    await waitFor(() =>
      expect(screen.getByTestId('user')).toHaveTextContent('Ana Atualizada'),
    );
    const patchCall = fetchSpy.mock.calls.find(([, init]) => init?.method === 'PATCH');
    expect(patchCall).toBeDefined();
    expect(requestBody(patchCall![1])).toEqual({ full_name: 'Ana Atualizada' });

    await userEvent.click(screen.getByRole('button', { name: 'sair' }));
    expect(screen.getByTestId('status')).toHaveTextContent('anonymous');
    expect(tokenStore.get()).toBeNull();
  });

  it('encerra a sessão quando uma rota protegida responde 401', async () => {
    tokenStore.set(makeToken());
    savePaymentSession({
      order_id: 5,
      amount: 10,
      currency: 'BRL',
      payment_link: 'https://checkout.stripe.com/c/pay/cs_5',
      provider_payment_link_id: 'cs_5',
    });
    mockFetch((url) => {
      if (url.endsWith('/users/me')) return jsonResponse(makeUser());
      return errorResponse(401, 'invalid or expired token');
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'));
    await userEvent.click(screen.getByRole('button', { name: 'consultar protegido' }));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'));
    expect(tokenStore.get()).toBeNull();
    // Expiração/401 não é logout explícito: as sessões de pagamento locais permanecem.
    expect(getStoredPaymentSession(5)).not.toBeNull();
  });

  it('ignora 401 de um token antigo quando a sessão atual já foi renovada', async () => {
    const oldToken = makeToken();
    const newToken = makeToken(240);
    tokenStore.set(oldToken);
    let resolveProtected: ((value: Response) => void) | null = null;
    const fetchSpy = mockFetch((url) => {
      if (url.endsWith('/users/me')) return jsonResponse(makeUser());
      return new Promise<Response>((resolve) => {
        resolveProtected = resolve;
      });
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'));
    const clickPromise = userEvent.click(screen.getByRole('button', { name: 'consultar protegido' }));
    await waitFor(() => expect(resolveProtected).not.toBeNull());
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    tokenStore.set(newToken);
    resolveProtected!(errorResponse(401, 'invalid or expired token'));
    await clickPromise;
    await new Promise((resolve) => window.setTimeout(resolve, 10));

    expect(screen.getByTestId('status')).toHaveTextContent('authenticated');
    expect(tokenStore.get()).toBe(newToken);
  });

  it('sincroniza login e logout feitos em outra aba', async () => {
    const newToken = makeToken();
    const fetchSpy = mockFetch(() => jsonResponse(makeUser({ full_name: 'Ana em outra aba' })));

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );
    expect(screen.getByTestId('status')).toHaveTextContent('anonymous');

    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: TOKEN_STORAGE_KEY, newValue: newToken }),
      );
    });
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'));
    expect(screen.getByTestId('user')).toHaveTextContent('Ana em outra aba');
    expect(screen.getByTestId('token')).toHaveTextContent(newToken);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    localStorage.removeItem(TOKEN_STORAGE_KEY);
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: TOKEN_STORAGE_KEY, newValue: null }));
    });
    expect(screen.getByTestId('status')).toHaveTextContent('anonymous');
    expect(screen.getByTestId('token')).toHaveTextContent('sem token');
  });

  it('limpa sessões de pagamento locais no logout explícito', async () => {
    tokenStore.set(makeToken());
    savePaymentSession({
      order_id: 6,
      amount: 20,
      currency: 'BRL',
      payment_link: 'https://checkout.stripe.com/c/pay/cs_6',
      provider_payment_link_id: 'cs_6',
    });
    mockFetch(() => jsonResponse(makeUser()));

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'));
    expect(getStoredPaymentSession(6)).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'sair' }));
    expect(screen.getByTestId('status')).toHaveTextContent('anonymous');
    expect(getStoredPaymentSession(6)).toBeNull();
  });

  it('rejeita resposta de login sem access_token válido', async () => {
    mockFetch(() => jsonResponse({ access_token: '   ', token_type: 'bearer' }));

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'entrar' }));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'));
    expect(tokenStore.get()).toBeNull();
  });

  it('descarta token expirado guardado antes de consultar a API', async () => {
    tokenStore.set(makeToken(-60));
    const fetchSpy = mockFetch(() => jsonResponse(makeUser()));

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'));
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(tokenStore.get()).toBeNull();
  });

  it('rejeita token de login expirado ou malformado', async () => {
    mockFetch(() => jsonResponse({ access_token: makeToken(-10), token_type: 'bearer' }));
    const first = render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'entrar' }));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'));
    expect(tokenStore.get()).toBeNull();
    first.unmount();

    mockFetch(() => jsonResponse({ access_token: 'token-solto', token_type: 'bearer' }));
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'entrar' }));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'));
    expect(tokenStore.get()).toBeNull();
  });
});

describe('ProtectedRoute', () => {
  it('redireciona visitante para login preservando o caminho interno', async () => {
    renderGuard('/conta?aba=1');

    expect(await screen.findByText('TELA DE LOGIN')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/login?redirect=%2Fconta%3Faba%3D1',
    );
  });

  it('bloqueia usuário comum na área administrativa', async () => {
    tokenStore.set(makeToken());
    mockFetch(() => jsonResponse(makeUser({ role: 'user' })));
    renderGuard('/admin/produtos', true);

    expect(await screen.findByText('Sala restrita do mercador')).toBeInTheDocument();
    expect(screen.queryByText('TELA ADMIN')).not.toBeInTheDocument();
  });

  it('libera administrador e rota protegida comum após bootstrap', async () => {
    tokenStore.set(makeToken());
    const fetchSpy = mockFetch(() => jsonResponse(makeUser({ role: 'admin' })));
    renderGuard('/admin/produtos', true);

    expect(await screen.findByText('TELA ADMIN')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('mostra erro de sessão e permite tentar novamente', async () => {
    tokenStore.set(makeToken());
    let attempt = 0;
    mockFetch(() => {
      attempt += 1;
      return attempt === 1
        ? errorResponse(503, 'serviço indisponível')
        : jsonResponse(makeUser({ role: 'user' }));
    });
    renderGuard('/conta');

    expect(await screen.findByText('Não foi possível conferir sua sessão')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('TELA DE CONTA')).toBeInTheDocument();
  });
});
