import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import OrderDetailPage from '../pages/OrderDetailPage';
import OrdersPage from '../pages/OrdersPage';
import {
  errorResponse,
  jsonResponse,
  makeOrder,
  makeOrderItem,
  makeProduct,
  mockFetch,
} from './fixtures';

function renderOrders(initialEntry = '/pedidos') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/pedidos" element={<OrdersPage />} />
        <Route path="/pedidos/:id" element={<OrderDetailPage />} />
        <Route path="/pedidos/:id/pagamento" element={<div>PAGAMENTO DO PEDIDO</div>} />
        <Route path="/catalogo" element={<div>CATALOGO</div>} />
        <Route path="/carrinho" element={<div>SACO</div>} />
        <Route path="/" element={<div>INICIO</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

function calledUrls(fetchSpy: ReturnType<typeof mockFetch>): string[] {
  return fetchSpy.mock.calls.map(([input]) =>
    typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url,
  );
}

describe('OrdersPage', () => {
  it('lista pedidos com estados, totais oficiais e atualização manual', async () => {
    const pending = makeOrder({
      id: 11,
      status: 'PENDING',
      payment_status: 'PENDING',
      total: 39.8,
      items: [makeOrderItem({ product_id: 1, quantity: 2, unit_price: 19.9 })],
    });
    const paid = makeOrder({ id: 10, status: 'CONFIRMED', payment_status: 'PAID', total: 100 });
    const updatedPending = makeOrder({
      id: 11,
      status: 'CONFIRMED',
      payment_status: 'PAID',
      total: 39.8,
      items: pending.items,
    });
    let calls = 0;
    const fetchSpy = mockFetch((url) => {
      if (url.includes('/orders?')) {
        calls += 1;
        return jsonResponse(calls === 1 ? [pending, paid] : [updatedPending, paid]);
      }
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderOrders();

    expect(await screen.findByRole('heading', { name: 'Pedido #11' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pedido #10' })).toBeInTheDocument();
    expect(screen.getByText('Pedido pendente')).toBeInTheDocument();
    expect(screen.getByText('Pagamento pendente')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Pagar agora/i })).toHaveAttribute(
      'href',
      '/pedidos/11/pagamento',
    );
    expect(screen.getByText(/R\$\s39,80/)).toBeInTheDocument();
    expect(screen.getAllByText(/2 × R\$\s19,90/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Item #1').length).toBeGreaterThan(0);
    expect(screen.getByText(/Atualizado/i)).toBeInTheDocument();
    expect(screen.getByText(/agora mesmo/i)).toBeInTheDocument();
    expect(calledUrls(fetchSpy)[0]).toContain('/orders?skip=0&limit=50');

    const refresh = screen.getByRole('button', { name: /Atualizar pedidos/i });
    await userEvent.click(refresh);

    await waitFor(() =>
      expect(screen.queryByRole('link', { name: /Pagar agora/i })).not.toBeInTheDocument(),
    );
    expect(screen.getAllByText('Pedido confirmado').length).toBeGreaterThan(0);
    expect(calls).toBe(2);
  });

  it('exibe erro 429, permite tentar novamente e mostra o estado vazio', async () => {
    let calls = 0;
    mockFetch((url) => {
      if (url.includes('/orders?')) {
        calls += 1;
        if (calls === 1) return errorResponse(429, 'rate limit');
        return jsonResponse([]);
      }
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderOrders();

    expect(
      await screen.findByText('Não foi possível abrir seus pedidos'),
    ).toBeInTheDocument();
    expect(screen.getByText(/Muitas requisições em pouco tempo/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Nenhum pedido ainda')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Conhecer o catálogo/i })).toBeInTheDocument();
    expect(calls).toBe(2);
  });

  it('carrega a próxima página de pedidos sob demanda', async () => {
    const firstPage = Array.from({ length: 50 }, (_, index) =>
      makeOrder({ id: index + 1, items: [] }),
    );
    const nextOrder = makeOrder({ id: 51, items: [] });
    const fetchSpy = mockFetch((url) => {
      if (url.includes('skip=0')) return jsonResponse(firstPage);
      if (url.includes('skip=50')) return jsonResponse([nextOrder]);
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderOrders();
    expect(await screen.findByText(/50 pedidos listados/i)).toBeInTheDocument();
    const loadMore = screen.getByRole('button', { name: 'Carregar mais pedidos' });
    await userEvent.click(loadMore);

    expect(await screen.findByRole('heading', { name: 'Pedido #51' })).toBeInTheDocument();
    expect(screen.getByText(/51 pedidos listados/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Carregar mais pedidos' })).not.toBeInTheDocument();
    expect(calledUrls(fetchSpy).some((url) => url.includes('skip=50&limit=50'))).toBe(true);
  });
});

describe('OrderDetailPage', () => {
  it('resolve nomes com limite, mostra resumo oficial e atualiza o pagamento manualmente', async () => {
    const pending = makeOrder({
      id: 5,
      status: 'PENDING',
      payment_status: 'PENDING',
      total: 45.3,
      items: [
        makeOrderItem({ product_id: 1, quantity: 2, unit_price: 19.9 }),
        makeOrderItem({ product_id: 2, quantity: 1, unit_price: 5.5 }),
      ],
    });
    const confirmed = makeOrder({
      id: 5,
      status: 'CONFIRMED',
      payment_status: 'PAID',
      total: 45.3,
      items: pending.items,
    });
    let orderCalls = 0;
    const fetchSpy = mockFetch((url) => {
      if (url.endsWith('/orders/5')) {
        orderCalls += 1;
        return jsonResponse(orderCalls === 1 ? pending : confirmed);
      }
      if (url.endsWith('/products/1')) {
        return jsonResponse(makeProduct({ id: 1, name: 'Espada de Cobre', price: 19.9 }));
      }
      if (url.endsWith('/products/2')) return errorResponse(404, 'product not found');
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderOrders('/pedidos/5');

    expect(
      await screen.findByRole('heading', { name: 'Pedido #5' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Espada de Cobre')).toBeInTheDocument();
    expect(await screen.findByText('Item #2')).toBeInTheDocument();
    expect(screen.getByText(/não teve o nome encontrado/i)).toBeInTheDocument();
    expect(screen.getByText('Aguardando pagamento')).toBeInTheDocument();
    expect(screen.getByText(/Atualizado/i)).toBeInTheDocument();
    expect(screen.getByText(/R\$\s45,30/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ir para pagamento/i })).toHaveAttribute(
      'href',
      '/pedidos/5/pagamento',
    );
    expect(
      screen.getByText(
        (_, element) =>
          element?.classList.contains('order-item__qty') === true &&
          /Quantidade:\s*2/.test(element.textContent ?? ''),
      ),
    ).toBeInTheDocument();
    expect(calledUrls(fetchSpy).filter((url) => url.endsWith('/products/2'))).toHaveLength(1);

    await userEvent.click(screen.getByRole('button', { name: /Atualizar pedido/i }));

    expect((await screen.findAllByText('Pagamento confirmado')).length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: /Ir para pagamento/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Explorar o catálogo/i })).toBeInTheDocument();
    expect(orderCalls).toBe(2);
  });

  it('mostra pedido não encontrado para id inválido e para 404 da API', async () => {
    const fetchSpy = mockFetch(() => errorResponse(500, 'não deveria chamar'));
    const invalid = renderOrders('/pedidos/abc');
    expect(screen.getByRole('heading', { name: 'Pedido não encontrado' })).toBeInTheDocument();
    expect(screen.getByText(/código do pedido não é válido/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    invalid.unmount();

    mockFetch(() => errorResponse(404, 'order not found'));
    renderOrders('/pedidos/999');
    expect(
      await screen.findByText(/A API não encontrou este pedido na sua conta/i),
    ).toBeInTheDocument();
  });
});
