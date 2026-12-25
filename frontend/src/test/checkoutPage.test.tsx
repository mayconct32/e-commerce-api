import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { ToastProvider } from '../context/ToastContext';
import CheckoutPage from '../pages/CheckoutPage';
import { saveCart, type CartItem } from '../utils/cart';
import {
  errorResponse,
  jsonResponse,
  makeOrder,
  makeProduct,
  makeToken,
  makeUser,
  mockFetch,
  requestBody,
} from './fixtures';

function cartResponse(items: ReturnType<typeof makeProduct>[], total: number): Response {
  return jsonResponse(items, { headers: { 'X-Total-Count': String(total) } });
}

function seedCart(items: CartItem[]) {
  saveCart(items);
}

function renderCheckout() {
  return render(
    <MemoryRouter initialEntries={['/checkout']}>
      <AuthProvider>
        <ToastProvider>
          <CartProvider>
            <Routes>
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/pedidos/:id/pagamento" element={<div>TELA DE PAGAMENTO</div>} />
              <Route path="/carrinho" element={<div>TELA DO SACO</div>} />
              <Route path="/catalogo" element={<div>TELA DO CATÁLOGO</div>} />
              <Route path="/" element={<div>TELA INICIAL</div>} />
            </Routes>
          </CartProvider>
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

function countCalls(
  fetchSpy: ReturnType<typeof mockFetch>,
  predicate: (url: string, init: RequestInit | undefined) => boolean,
): number {
  return fetchSpy.mock.calls.filter(([input, init]) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    return predicate(url, init);
  }).length;
}

describe('CheckoutPage', () => {
  it('sincroniza preços, envia só ids/quantidades, limpa o saco e abre o pagamento', async () => {
    seedCart([{ productId: 1, name: 'Nome Antigo', price: 19.9, quantity: 2, addedAt: 1 }]);
    const token = makeToken();
    localStorage.setItem('emporio.token.v1', token);
    const updatedProduct = makeProduct({ id: 1, name: 'Espada de Cobre', price: 25 });
    const created = makeOrder({ id: 9, total: 50 });
    const fetchSpy = mockFetch((url, init) => {
      if (url.endsWith('/users/me')) return jsonResponse(makeUser());
      if (url.includes('/products?')) return cartResponse([updatedProduct], 1);
      if (url.endsWith('/orders') && init?.method === 'POST') return jsonResponse(created, { status: 201 });
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderCheckout();

    expect(await screen.findByText('Ana Aventureira')).toBeInTheDocument();
    expect(
      await screen.findByText(/2 × R\$\s25,00 por unidade/),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/R\$\s50,00/).length).toBeGreaterThan(0);

    await userEvent.click(screen.getByRole('button', { name: /Confirmar pedido/i }));

    expect(await screen.findByText('TELA DE PAGAMENTO')).toBeInTheDocument();
    const orderCalls = fetchSpy.mock.calls.filter(([input]) => String(input).endsWith('/orders'));
    expect(orderCalls).toHaveLength(1);
    expect(requestBody(orderCalls[0]![1])).toEqual({
      items: [{ product_id: 1, quantity: 2 }],
    });
    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem('emporio.cart.v1') ?? '{}') as {
        items?: unknown[];
      };
      expect(stored.items).toEqual([]);
    });
    expect(await screen.findByText(/Pedido #9 criado/i)).toBeInTheDocument();
  });

  it('bloqueia o envio quando o catálogo completo não contém mais um item', async () => {
    seedCart([{ productId: 77, name: 'Relíquia Perdida', price: 10, quantity: 1, addedAt: 1 }]);
    const fetchSpy = mockFetch((url) => {
      if (url.includes('/products?')) return cartResponse([], 0);
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderCheckout();

    expect(await screen.findByText('Revise os itens antes de confirmar')).toBeInTheDocument();
    expect(screen.getAllByText(/Relíquia Perdida/).length).toBeGreaterThan(0);
    expect(screen.getByText(/não aparece mais entre os produtos ativos/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Confirmar pedido/i })).toBeDisabled();
    expect(countCalls(fetchSpy, (_url, init) => init?.method === 'POST')).toBe(0);
  });

  it('preserva o saco e traduz erro de produto removido ao criar o pedido', async () => {
    seedCart([{ productId: 1, name: 'Espada de Cobre', price: 19.9, quantity: 2, addedAt: 1 }]);
    const fetchSpy = mockFetch((url, init) => {
      if (url.includes('/products?')) {
        return cartResponse([makeProduct({ id: 1, price: 19.9 })], 1);
      }
      if (url.endsWith('/orders') && init?.method === 'POST') {
        return errorResponse(400, 'product 1 not found');
      }
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderCheckout();
    await screen.findByText(/2 × R\$\s19,90 por unidade/);
    const confirm = screen.getByRole('button', { name: /Confirmar pedido/i });
    await userEvent.click(confirm);

    expect(
      await screen.findByText('Pedido não criado'),
    ).toBeInTheDocument();
    expect(
      screen.getByText((_, element) =>
        Boolean(element?.classList.contains('alert__body') &&
          element.textContent?.includes(
            'Um dos produtos do saco não existe mais no catálogo. Revise o saco antes de confirmar.',
          )),
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Checkout' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Confirmar pedido/i })).toBeEnabled();
    expect(
      countCalls(fetchSpy, (url, init) => url.endsWith('/orders') && init?.method === 'POST'),
    ).toBe(1);
    const stored = JSON.parse(localStorage.getItem('emporio.cart.v1') ?? '{}') as {
      items?: CartItem[];
    };
    expect(stored.items).toHaveLength(1);
    expect(stored.items?.[0]?.productId).toBe(1);
  });

  it('mostra estado vazio sem consultar o catálogo', async () => {
    const fetchSpy = mockFetch(() => errorResponse(500, 'não deveria chamar'));
    renderCheckout();

    expect(screen.getByRole('heading', { name: 'Seu saco está vazio' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Explorar o catálogo/i })).toBeInTheDocument();
    await waitFor(() => expect(fetchSpy).not.toHaveBeenCalled());
  });
});
