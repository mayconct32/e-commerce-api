import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ProductForm } from '../components/admin/ProductForm';
import { UserEditForm } from '../components/admin/UserEditForm';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import AdminProductsPage from '../pages/admin/AdminProductsPage';
import AdminUsersPage from '../pages/admin/AdminUsersPage';
import { tokenStore } from '../api/token';
import {
  errorResponse,
  jsonResponse,
  makeProduct,
  makeToken,
  makeUser,
  mockFetch,
  requestBody,
} from './fixtures';

function countCalls(
  fetchSpy: ReturnType<typeof mockFetch>,
  predicate: (url: string, init: RequestInit | undefined) => boolean,
): number {
  return fetchSpy.mock.calls.filter(([input, init]) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    return predicate(url, init);
  }).length;
}

function lastBody(
  fetchSpy: ReturnType<typeof mockFetch>,
  predicate: (url: string, init: RequestInit | undefined) => boolean,
): unknown {
  const calls = fetchSpy.mock.calls.filter(([input, init]) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    return predicate(url, init);
  });
  return requestBody(calls.at(-1)?.[1]);
}

describe('ProductForm', () => {
  it('valida campos e cadastra produto com preço convertido para reais', async () => {
    const onSaved = vi.fn();
    const fetchSpy = mockFetch((_url, init) => {
      if (init?.method === 'POST') {
        const body = requestBody(init) as { name: string; description: string; price: number };
        return jsonResponse(
          makeProduct({
            id: 12,
            name: body.name,
            description: body.description,
            price: body.price,
          }),
          { status: 201 },
        );
      }
      return errorResponse(500, 'rota inesperada');
    });

    render(<ProductForm editing={null} onSaved={onSaved} onCancelEdit={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: /Cadastrar produto/i }));
    expect(screen.getByText('Informe o nome do produto.')).toBeInTheDocument();
    expect(screen.getByText('Informe o preço do produto.')).toBeInTheDocument();
    expect(countCalls(fetchSpy, () => true)).toBe(0);

    await userEvent.type(screen.getByLabelText(/^Nome/), '  Poção de Cura  ');
    await userEvent.type(screen.getByLabelText(/^Descrição/), '  Restaura 10 de vida.  ');
    await userEvent.type(screen.getByLabelText(/^Preço em reais/), '19,999');
    await userEvent.click(screen.getByRole('button', { name: /Cadastrar produto/i }));
    expect(screen.getByText('Use no máximo duas casas decimais.')).toBeInTheDocument();
    expect(countCalls(fetchSpy, () => true)).toBe(0);

    await userEvent.clear(screen.getByLabelText(/^Preço em reais/));
    await userEvent.type(screen.getByLabelText(/^Preço em reais/), '19,90');
    await userEvent.click(screen.getByRole('button', { name: /Cadastrar produto/i }));

    await waitFor(() =>
      expect(onSaved).toHaveBeenCalledWith(
        expect.objectContaining({ id: 12, name: 'Poção de Cura', price: 19.9 }),
        'created',
      ),
    );
    const postCall = fetchSpy.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(String(postCall?.[0])).toMatch(/\/products$/);
    expect(requestBody(postCall?.[1])).toEqual({
      name: 'Poção de Cura',
      description: 'Restaura 10 de vida.',
      price: 19.9,
    });
    expect(screen.getByLabelText(/^Nome/)).toHaveValue('');
    expect(screen.getByLabelText(/^Descrição/)).toHaveValue('');
    expect(screen.getByLabelText(/^Preço em reais/)).toHaveValue('');
  });

  it('edita apenas os campos alterados e avisa quando nada mudou', async () => {
    const editing = makeProduct({
      id: 5,
      name: 'Escudo de Madeira',
      description: 'Descrição antiga',
      price: 12.5,
      is_active: true,
    });
    const updated = {
      ...editing,
      name: 'Escudo de Ferro',
      description: '',
      price: 25,
      is_active: false,
    };
    const onSaved = vi.fn();
    const fetchSpy = mockFetch((_url, init) => {
      if (init?.method === 'PATCH') return jsonResponse(updated);
      return errorResponse(500, 'rota inesperada');
    });

    render(<ProductForm editing={editing} onSaved={onSaved} onCancelEdit={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: /Salvar alterações/i }));
    expect(screen.getByText('Nenhuma alteração para salvar.')).toBeInTheDocument();
    expect(countCalls(fetchSpy, () => true)).toBe(0);

    await userEvent.clear(screen.getByLabelText(/^Nome/));
    await userEvent.type(screen.getByLabelText(/^Nome/), 'Escudo de Ferro');
    await userEvent.clear(screen.getByLabelText(/^Descrição/));
    await userEvent.clear(screen.getByLabelText(/^Preço em reais/));
    await userEvent.type(screen.getByLabelText(/^Preço em reais/), '25,00');
    await userEvent.click(screen.getByLabelText('Produto ativo no catálogo'));
    await userEvent.click(screen.getByRole('button', { name: /Salvar alterações/i }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(updated, 'updated'));
    const patchCall = fetchSpy.mock.calls.find(([, init]) => init?.method === 'PATCH');
    expect(String(patchCall?.[0])).toMatch(/\/products\/5$/);
    expect(requestBody(patchCall?.[1])).toEqual({
      name: 'Escudo de Ferro',
      description: '',
      price: 25,
      is_active: false,
    });
  });
});

describe('UserEditForm', () => {
  it('valida e atualiza outro usuário sem expor campos fora do contrato', async () => {
    const target = makeUser({
      id: 2,
      full_name: 'Beto Mercador',
      email: 'beto@example.com',
      role: 'user',
    });
    const updated = {
      ...target,
      full_name: 'Beto Atualizado',
      email: 'beto.novo@example.com',
    };
    const onSaved = vi.fn();
    const fetchSpy = mockFetch((_url, init) => {
      if (init?.method === 'PATCH') return jsonResponse(updated);
      return errorResponse(500, 'rota inesperada');
    });

    render(
      <AuthProvider>
        <ToastProvider>
          <UserEditForm user={target} onSaved={onSaved} onCancel={vi.fn()} />
        </ToastProvider>
      </AuthProvider>,
    );

    expect(screen.getByText(/A API permite alterar apenas nome completo e e-mail/i)).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Salvar alterações/i }));
    expect(screen.getByText('Nenhuma alteração para salvar.')).toBeInTheDocument();
    expect(countCalls(fetchSpy, () => true)).toBe(0);

    await userEvent.clear(screen.getByLabelText(/^E-mail/));
    await userEvent.type(screen.getByLabelText(/^E-mail/), 'email-invalido');
    await userEvent.click(screen.getByRole('button', { name: /Salvar alterações/i }));
    expect(screen.getByText('Informe um e-mail válido.')).toBeInTheDocument();
    expect(countCalls(fetchSpy, () => true)).toBe(0);

    await userEvent.clear(screen.getByLabelText(/^Nome completo/));
    await userEvent.type(screen.getByLabelText(/^Nome completo/), 'Beto Atualizado');
    await userEvent.clear(screen.getByLabelText(/^E-mail/));
    await userEvent.type(screen.getByLabelText(/^E-mail/), 'beto.novo@example.com');
    await userEvent.click(screen.getByRole('button', { name: /Salvar alterações/i }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(updated));
    const patchCall = fetchSpy.mock.calls.find(([, init]) => init?.method === 'PATCH');
    expect(String(patchCall?.[0])).toMatch(/\/users\/2$/);
    expect(requestBody(patchCall?.[1])).toEqual({
      full_name: 'Beto Atualizado',
      email: 'beto.novo@example.com',
    });
    expect(await screen.findByText('Usuário #2 atualizado.')).toBeInTheDocument();
  });

  it('atualiza o próprio perfil pelo AuthContext', async () => {
    tokenStore.set(makeToken());
    const original = makeUser({ id: 1, full_name: 'Ana Aventureira' });
    const updated = { ...original, full_name: 'Ana Nova' };
    const fetchSpy = mockFetch((url, init) => {
      if (url.endsWith('/users/me')) return jsonResponse(original);
      if (url.endsWith('/users/1') && init?.method === 'PATCH') return jsonResponse(updated);
      return errorResponse(500, 'rota inesperada');
    });
    function AuthName() {
      const { user } = useAuth();
      return <span data-testid="auth-name">{user?.full_name ?? 'carregando'}</span>;
    }
    const onSaved = vi.fn();

    render(
      <AuthProvider>
        <ToastProvider>
          <AuthName />
          <UserEditForm user={original} onSaved={onSaved} onCancel={vi.fn()} />
        </ToastProvider>
      </AuthProvider>,
    );

    await waitFor(() =>
      expect(screen.getByTestId('auth-name')).toHaveTextContent('Ana Aventureira'),
    );
    await userEvent.clear(screen.getByLabelText(/^Nome completo/));
    await userEvent.type(screen.getByLabelText(/^Nome completo/), 'Ana Nova');
    await userEvent.click(screen.getByRole('button', { name: /Salvar alterações/i }));

    await waitFor(() =>
      expect(screen.getByTestId('auth-name')).toHaveTextContent('Ana Nova'),
    );
    expect(await screen.findByText('Seu perfil foi atualizado.')).toBeInTheDocument();
    expect(onSaved).toHaveBeenCalledWith(updated);
    expect(lastBody(fetchSpy, (url) => url.endsWith('/users/1'))).toEqual({
      full_name: 'Ana Nova',
    });
  });
});

describe('AdminProductsPage', () => {
  it('lista, desativa com confirmação e reativa produtos', async () => {
    const active = makeProduct({ id: 1, name: 'Espada de Cobre' });
    const inactive = { ...active, is_active: false };
    const fetchSpy = mockFetch((url, init) => {
      if (url.includes('/products?') && init?.method === 'GET') {
        return jsonResponse([active], { headers: { 'X-Total-Count': '1' } });
      }
      if (url.endsWith('/products/1') && init?.method === 'DELETE') {
        return jsonResponse(inactive);
      }
      if (url.endsWith('/products/1') && init?.method === 'PATCH') {
        return jsonResponse(active);
      }
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    render(
      <MemoryRouter initialEntries={['/admin/produtos']}>
        <ToastProvider>
          <Routes>
            <Route path="/admin/produtos" element={<AdminProductsPage />} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Espada de Cobre' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Desativar/i }));
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Desativar “Espada de Cobre”?');
    await userEvent.click(screen.getByRole('button', { name: 'Sim, desativar' }));

    expect(await screen.findByText('Produto #1 está inativo')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Espada de Cobre' })).not.toBeInTheDocument();
    expect(countCalls(fetchSpy, (url, init) => url.endsWith('/products/1') && init?.method === 'DELETE')).toBe(1);

    await userEvent.click(screen.getByRole('button', { name: 'Reativar agora' }));
    expect(await screen.findByRole('heading', { name: 'Espada de Cobre' })).toBeInTheDocument();
    expect(screen.queryByText('Produto #1 está inativo')).not.toBeInTheDocument();
    expect(countCalls(fetchSpy, (url, init) => url.endsWith('/products/1') && init?.method === 'PATCH')).toBe(1);
  });

  it('mantém foco no diálogo de desativação, fecha com Escape e devolve o foco ao gatilho', async () => {
    const active = makeProduct({ id: 1, name: 'Espada de Cobre' });
    mockFetch((url, init) => {
      if (url.includes('/products?') && init?.method === 'GET') {
        return jsonResponse([active], { headers: { 'X-Total-Count': '1' } });
      }
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    render(
      <MemoryRouter initialEntries={['/admin/produtos']}>
        <ToastProvider>
          <Routes>
            <Route path="/admin/produtos" element={<AdminProductsPage />} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );

    const trigger = await screen.findByRole('button', { name: /Desativar/i });
    await userEvent.click(trigger);
    const dialog = screen.getByRole('alertdialog');
    const cancel = screen.getByRole('button', { name: 'Cancelar' });
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    expect(document.activeElement).toBe(cancel);

    await userEvent.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });

  it('consulta produto inativo pelo código e valida código inválido', async () => {
    const active = makeProduct({ id: 1, name: 'Espada de Cobre' });
    const inactive = makeProduct({ id: 99, name: 'Relíquia Antiga', is_active: false });
    const fetchSpy = mockFetch((url) => {
      if (url.includes('/products?') && url.includes('limit=20')) {
        return jsonResponse([active], { headers: { 'X-Total-Count': '1' } });
      }
      if (url.endsWith('/products/99')) return jsonResponse(inactive);
      if (url.endsWith('/products/404')) return errorResponse(404, 'product not found');
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    render(
      <MemoryRouter initialEntries={['/admin/produtos']}>
        <ToastProvider>
          <Routes>
            <Route path="/admin/produtos" element={<AdminProductsPage />} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>,
    );
    await screen.findByRole('heading', { name: 'Espada de Cobre' });

    const lookup = screen.getByLabelText('Consultar produto por código');
    await userEvent.type(lookup, 'abc');
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(screen.getByText(/código de produto válido/i)).toBeInTheDocument();

    await userEvent.clear(lookup);
    await userEvent.type(lookup, '404');
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(
      await screen.findByText('Nenhum produto encontrado com o código #404.'),
    ).toBeInTheDocument();

    await userEvent.clear(lookup);
    await userEvent.type(lookup, '99');
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(
      await screen.findByRole('heading', { name: 'Editar produto #99' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Este produto está inativo e não aparece na listagem do catálogo/,
      ),
    ).toBeInTheDocument();
    expect(countCalls(fetchSpy, (url) => url.endsWith('/products/99'))).toBe(1);
  });
});

describe('AdminUsersPage', () => {
  it('lista usuários e edita outro usuário preservando o papel exibido', async () => {
    tokenStore.set(makeToken());
    const admin = makeUser({ id: 1, full_name: 'Ana Admin', email: 'ana@example.com', role: 'admin' });
    const target = makeUser({ id: 2, full_name: 'Beto Mercador', email: 'beto@example.com', role: 'user' });
    const updated = { ...target, email: 'beto.novo@example.com' };
    const fetchSpy = mockFetch((url, init) => {
      if (url.endsWith('/users/me')) return jsonResponse(admin);
      if (url.includes('/users?') && init?.method === 'GET') {
        return jsonResponse([admin, target]);
      }
      if (url.endsWith('/users/2') && init?.method === 'PATCH') {
        return jsonResponse(updated);
      }
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    render(
      <MemoryRouter initialEntries={['/admin/usuarios']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/admin/usuarios" element={<AdminUsersPage />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Beto Mercador' })).toBeInTheDocument();
    const targetRow = screen.getByRole('heading', { name: 'Beto Mercador' }).closest('li');
    expect(targetRow).not.toBeNull();
    expect(within(targetRow!).getByText('Aventureiro')).toBeInTheDocument();
    expect(within(targetRow!).getByText(/beto@example.com/)).toBeInTheDocument();

    await userEvent.click(within(targetRow!).getByRole('button', { name: /Editar/i }));
    expect(
      await screen.findByRole('heading', { name: 'Editar usuário #2' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Papel \(aventureiro\)/)).toBeInTheDocument();

    await userEvent.clear(screen.getByLabelText(/^E-mail/));
    await userEvent.type(screen.getByLabelText(/^E-mail/), 'beto.novo@example.com');
    await userEvent.click(screen.getByRole('button', { name: /Salvar alterações/i }));

    await waitFor(() =>
      expect(screen.getAllByText(/beto.novo@example.com/).length).toBeGreaterThan(0),
    );
    expect(lastBody(fetchSpy, (url) => url.endsWith('/users/2'))).toEqual({
      email: 'beto.novo@example.com',
    });
    expect(await screen.findByText('Usuário #2 atualizado.')).toBeInTheDocument();
    expect(screen.getAllByText('Aventureiro').length).toBeGreaterThan(0);
  });
});
