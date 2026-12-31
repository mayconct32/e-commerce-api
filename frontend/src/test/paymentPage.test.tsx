import { StrictMode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { PaymentLink, PaymentVerification } from '../api/types';
import { ToastProvider } from '../context/ToastContext';
import PaymentPage from '../pages/PaymentPage';
import {
  getStoredPaymentSession,
  savePaymentSession,
} from '../utils/paymentSession';
import {
  errorResponse,
  jsonResponse,
  makeOrder,
  makeProduct,
  mockFetch,
  requestBody,
} from './fixtures';

function link(overrides: Partial<PaymentLink> = {}): PaymentLink {
  return {
    order_id: 7,
    amount: 39.8,
    currency: 'BRL',
    payment_link: 'https://checkout.stripe.com/c/pay/cs_7',
    provider_payment_link_id: 'plink_7',
    ...overrides,
  };
}

function renderPayment(orderId: number, options: { strict?: boolean } = {}) {
  const tree = (
    <MemoryRouter initialEntries={[`/pedidos/${orderId}/pagamento`]}>
      <ToastProvider>
        <Routes>
          <Route path="/pedidos/:id/pagamento" element={<PaymentPage />} />
          <Route path="/pedidos/:id" element={<div>TELA DO PEDIDO</div>} />
          <Route path="/pedidos" element={<div>TELA DE PEDIDOS</div>} />
          <Route path="/catalogo" element={<div>TELA DO CATÁLOGO</div>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>
  );
  return render(options.strict ? <StrictMode>{tree}</StrictMode> : tree);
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

function bodyFor(
  fetchSpy: ReturnType<typeof mockFetch>,
  predicate: (url: string, init: RequestInit | undefined) => boolean,
): unknown {
  const call = fetchSpy.mock.calls.find(([input, init]) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    return predicate(url, init);
  });
  return requestBody(call?.[1]);
}

describe('PaymentPage', () => {
  it('gera um único link, salva a sessão e só verifica por ação explícita', async () => {
    const pending = makeOrder({
      id: 7,
      items: [{ product_id: 1, quantity: 2, unit_price: 19.9 }],
    });
    const paid = makeOrder({
      id: 7,
      status: 'CONFIRMED',
      payment_status: 'PAID',
      items: pending.items,
    });
    let orderGets = 0;
    const fetchSpy = mockFetch((url, init) => {
      if (url.endsWith('/orders/7') && init?.method === 'GET') {
        orderGets += 1;
        return jsonResponse(orderGets === 1 ? pending : paid);
      }
      if (url.endsWith('/products/1')) return jsonResponse(makeProduct({ id: 1 }));
      if (url.endsWith('/payments/create-link') && init?.method === 'POST') {
        return jsonResponse(link());
      }
      if (url.endsWith('/payments/verify') && init?.method === 'POST') {
        const verification: PaymentVerification = {
          order_id: 7,
          payment_status: 'PAID',
          order_status: 'CONFIRMED',
          payment_id: 'pi_7',
        };
        return jsonResponse(verification);
      }
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderPayment(7, { strict: true });

    const openLink = await screen.findByRole('link', { name: /Abrir pagamento no Stripe/i });
    expect(openLink).toHaveAttribute('href', 'https://checkout.stripe.com/c/pay/cs_7');
    expect(openLink).toHaveAttribute('target', '_blank');
    expect(openLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(await screen.findByText('Espada de Cobre')).toBeInTheDocument();

    expect(
      countCalls(fetchSpy, (url) => url.endsWith('/payments/create-link')),
    ).toBe(1);
    expect(bodyFor(fetchSpy, (url) => url.endsWith('/payments/create-link'))).toEqual({
      order_id: 7,
    });
    expect(getStoredPaymentSession(7)).toMatchObject({
      providerPaymentLinkId: 'plink_7',
      paymentLink: 'https://checkout.stripe.com/c/pay/cs_7',
      amount: 39.8,
    });

    expect(screen.getByText(/A API envia o retorno do Stripe/i)).toBeInTheDocument();
    expect(screen.getByText('/api/v1/payments/success')).toBeInTheDocument();
    expect(countCalls(fetchSpy, (url) => url.endsWith('/payments/verify'))).toBe(0);
    expect(screen.queryByText('Pagamento confirmado')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Verificar pagamento/i }));

    expect(
      await screen.findByRole('heading', { name: 'Pagamento confirmado' }),
    ).toBeInTheDocument();
    expect(
      countCalls(fetchSpy, (url) => url.endsWith('/payments/verify')),
    ).toBe(1);
    expect(bodyFor(fetchSpy, (url) => url.endsWith('/payments/verify'))).toEqual({
      order_id: 7,
      payment_id: 'plink_7',
    });
    expect(orderGets).toBeGreaterThanOrEqual(2);
    expect(getStoredPaymentSession(7)?.lastVerification).toMatchObject({
      paymentStatus: 'PAID',
      orderStatus: 'CONFIRMED',
      paymentId: 'pi_7',
    });
    expect(
      countCalls(fetchSpy, (url) => url.endsWith('/payments/create-link')),
    ).toBe(1);
  });

  it('reaproveita sessão armazenada e permite gerar novo link após falha de verificação', async () => {
    savePaymentSession({
      order_id: 7,
      amount: 39.8,
      currency: 'BRL',
      payment_link: 'https://checkout.stripe.com/c/pay/cs_seed',
      provider_payment_link_id: 'plink_seed',
    });
    let verifyCalls = 0;
    const pending = makeOrder({ id: 7, items: [{ product_id: 1, quantity: 2, unit_price: 19.9 }] });
    const fetchSpy = mockFetch((url, init) => {
      if (url.endsWith('/orders/7') && init?.method === 'GET') return jsonResponse(pending);
      if (url.endsWith('/products/1')) return jsonResponse(makeProduct({ id: 1 }));
      if (url.endsWith('/payments/create-link') && init?.method === 'POST') {
        return jsonResponse(
          link({
            payment_link: 'https://checkout.stripe.com/c/pay/cs_novo',
            provider_payment_link_id: 'plink_novo',
          }),
        );
      }
      if (url.endsWith('/payments/verify') && init?.method === 'POST') {
        verifyCalls += 1;
        if (verifyCalls === 1) {
          return errorResponse(400, 'payment link expired or cancelled');
        }
        return jsonResponse({
          payment_status: 'PAID',
          order_status: 'CONFIRMED',
          payment_id: 'pi_7',
        });
      }
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderPayment(7);

    expect(await screen.findByRole('link', { name: /Abrir pagamento no Stripe/i })).toHaveAttribute(
      'href',
      'https://checkout.stripe.com/c/pay/cs_seed',
    );
    expect(countCalls(fetchSpy, (url) => url.endsWith('/payments/create-link'))).toBe(0);

    await userEvent.click(screen.getByRole('button', { name: /Verificar pagamento/i }));
    expect(await screen.findByText('Verificação não confirmada')).toBeInTheDocument();
    expect(screen.getByText('O link de pagamento expirou ou foi cancelado.')).toBeInTheDocument();
    expect(screen.getByText(/Gere um novo link de pagamento/i)).toBeInTheDocument();
    expect(bodyFor(fetchSpy, (url) => url.endsWith('/payments/verify'))).toEqual({
      order_id: 7,
      payment_id: 'plink_seed',
    });

    await userEvent.click(screen.getByRole('button', { name: 'Gerar novo link' }));
    await waitFor(() =>
      expect(screen.getByRole('link', { name: /Abrir pagamento no Stripe/i })).toHaveAttribute(
        'href',
        'https://checkout.stripe.com/c/pay/cs_novo',
      ),
    );
    expect(countCalls(fetchSpy, (url) => url.endsWith('/payments/create-link'))).toBe(1);
    expect(getStoredPaymentSession(7)?.providerPaymentLinkId).toBe('plink_novo');

    await userEvent.click(screen.getByRole('button', { name: /Verificar pagamento/i }));
    await waitFor(() => expect(verifyCalls).toBe(2));
    const verifyBodies = fetchSpy.mock.calls
      .filter(([input]) => String(input).endsWith('/payments/verify'))
      .map(([, init]) => requestBody(init));
    expect(verifyBodies[1]).toEqual({ order_id: 7, payment_id: 'plink_novo' });
    expect(
      await screen.findByRole('heading', { name: 'Pagamento confirmado' }),
    ).toBeInTheDocument();
  });

  it('mostra erro 429 sem repetir create-link automaticamente', async () => {
    const pending = makeOrder({ id: 7, items: [{ product_id: 1, quantity: 2, unit_price: 19.9 }] });
    const fetchSpy = mockFetch((url, init) => {
      if (url.endsWith('/orders/7') && init?.method === 'GET') return jsonResponse(pending);
      if (url.endsWith('/products/1')) return jsonResponse(makeProduct({ id: 1 }));
      if (url.endsWith('/payments/create-link') && init?.method === 'POST') {
        return errorResponse(429, 'rate limit exceeded');
      }
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderPayment(7);

    expect(
      await screen.findByText('Não foi possível gerar o link de pagamento'),
    ).toBeInTheDocument();
    expect(screen.getByText(/Muitas requisições em pouco tempo/i)).toBeInTheDocument();
    expect(screen.getByText(/6 requisições por minuto/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar gerar link novamente' })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Atualizar pedido/i })).toBeEnabled();

    await new Promise((resolve) => window.setTimeout(resolve, 20));
    expect(
      countCalls(fetchSpy, (url) => url.endsWith('/payments/create-link')),
    ).toBe(1);
    expect(getStoredPaymentSession(7)).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Tentar gerar link novamente' }));
    await waitFor(() =>
      expect(
        countCalls(fetchSpy, (url) => url.endsWith('/payments/create-link')),
      ).toBe(2),
    );
  });

  it('pede atualização quando o pedido já foi pago e não chama create-link de novo', async () => {
    const pending = makeOrder({ id: 7, items: [{ product_id: 1, quantity: 2, unit_price: 19.9 }] });
    const paid = makeOrder({ id: 7, status: 'CONFIRMED', payment_status: 'PAID' });
    let orderGets = 0;
    const fetchSpy = mockFetch((url, init) => {
      if (url.endsWith('/orders/7') && init?.method === 'GET') {
        orderGets += 1;
        return jsonResponse(orderGets === 1 ? pending : paid);
      }
      if (url.endsWith('/products/1')) return jsonResponse(makeProduct({ id: 1 }));
      if (url.endsWith('/payments/create-link') && init?.method === 'POST') {
        return errorResponse(400, 'order is already paid');
      }
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderPayment(7);

    expect(await screen.findByText('Este pedido já foi pago.')).toBeInTheDocument();
    expect(screen.getByText(/Atualize o pedido para ver o estado atualizado/i)).toBeInTheDocument();
    expect(countCalls(fetchSpy, (url) => url.endsWith('/payments/create-link'))).toBe(1);

    await userEvent.click(screen.getByRole('button', { name: 'Atualizar pedido' }));
    expect(
      await screen.findByRole('heading', { name: 'Pagamento confirmado' }),
    ).toBeInTheDocument();
    expect(orderGets).toBeGreaterThanOrEqual(2);
    expect(countCalls(fetchSpy, (url) => url.endsWith('/payments/create-link'))).toBe(1);
  });

  it('não cria link para pedido já pago ou cancelado', async () => {
    const paid = makeOrder({ id: 7, status: 'CONFIRMED', payment_status: 'PAID' });
    const firstFetch = mockFetch((url) => {
      if (url.endsWith('/orders/7')) return jsonResponse(paid);
      return errorResponse(500, `rota inesperada: ${url}`);
    });
    const { unmount } = renderPayment(7);
    expect(
      await screen.findByRole('heading', { name: 'Pagamento confirmado' }),
    ).toBeInTheDocument();
    expect(countCalls(firstFetch, (url) => url.endsWith('/payments/create-link'))).toBe(0);
    expect(
      screen.getAllByRole('link', { name: /Ver detalhes do pedido/i }).length,
    ).toBeGreaterThan(0);
    unmount();
    vi.restoreAllMocks();

    const cancelled = makeOrder({ id: 7, status: 'CANCELLED', payment_status: 'PENDING' });
    const secondFetch = mockFetch((url) => {
      if (url.endsWith('/orders/7')) return jsonResponse(cancelled);
      return errorResponse(500, `rota inesperada: ${url}`);
    });
    renderPayment(7);
    expect(
      await screen.findByRole('heading', { name: 'Pedido cancelado' }),
    ).toBeInTheDocument();
    expect(countCalls(secondFetch, (url) => url.endsWith('/payments/create-link'))).toBe(0);
  });

  it('rejeita link devolvido que não corresponde ao pedido ou ao valor oficial', async () => {
    const pending = makeOrder({ id: 7, items: [{ product_id: 1, quantity: 2, unit_price: 19.9 }] });
    const fetchSpy = mockFetch((url, init) => {
      if (url.endsWith('/orders/7') && init?.method === 'GET') return jsonResponse(pending);
      if (url.endsWith('/products/1')) return jsonResponse(makeProduct({ id: 1 }));
      if (url.endsWith('/payments/create-link') && init?.method === 'POST') {
        return jsonResponse(link({ amount: 1 }));
      }
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderPayment(7);

    expect(
      await screen.findByText(/não corresponde a este pedido/i),
    ).toBeInTheDocument();
    expect(getStoredPaymentSession(7)).toBeNull();
    expect(screen.queryByRole('link', { name: /Abrir pagamento no Stripe/i })).not.toBeInTheDocument();
    expect(countCalls(fetchSpy, (url) => url.endsWith('/payments/create-link'))).toBe(1);
  });

  it('descarta sessão local de outro valor e gera um novo link coerente', async () => {
    savePaymentSession({
      order_id: 7,
      amount: 10,
      currency: 'BRL',
      payment_link: 'https://checkout.stripe.com/c/pay/cs_antigo',
      provider_payment_link_id: 'plink_antigo',
    });
    const pending = makeOrder({ id: 7, items: [{ product_id: 1, quantity: 2, unit_price: 19.9 }] });
    const fetchSpy = mockFetch((url, init) => {
      if (url.endsWith('/orders/7') && init?.method === 'GET') return jsonResponse(pending);
      if (url.endsWith('/products/1')) return jsonResponse(makeProduct({ id: 1 }));
      if (url.endsWith('/payments/create-link') && init?.method === 'POST') {
        return jsonResponse(
          link({
            payment_link: 'https://checkout.stripe.com/c/pay/cs_novo',
            provider_payment_link_id: 'plink_novo',
          }),
        );
      }
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderPayment(7);

    expect(await screen.findByRole('link', { name: /Abrir pagamento no Stripe/i })).toHaveAttribute(
      'href',
      'https://checkout.stripe.com/c/pay/cs_novo',
    );
    expect(countCalls(fetchSpy, (url) => url.endsWith('/payments/create-link'))).toBe(1);
    expect(getStoredPaymentSession(7)?.providerPaymentLinkId).toBe('plink_novo');
  });

  it('copia o link de pagamento para a área de transferência', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    savePaymentSession(link());
    const pending = makeOrder({ id: 7, items: [{ product_id: 1, quantity: 2, unit_price: 19.9 }] });
    mockFetch((url, init) => {
      if (url.endsWith('/orders/7') && init?.method === 'GET') return jsonResponse(pending);
      if (url.endsWith('/products/1')) return jsonResponse(makeProduct({ id: 1 }));
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderPayment(7);
    const copyButton = await screen.findByRole('button', { name: /Copiar link de pagamento/i });
    await userEvent.click(copyButton);

    expect(writeText).toHaveBeenCalledWith('https://checkout.stripe.com/c/pay/cs_7');
    expect(await screen.findByRole('button', { name: /Link copiado/i })).toBeInTheDocument();
  });
});
