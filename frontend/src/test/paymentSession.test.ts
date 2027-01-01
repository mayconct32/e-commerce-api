import { describe, expect, it, vi } from 'vitest';
import { makeOrder, mockFetch, errorResponse, jsonResponse } from './fixtures';
import type { PaymentLink } from '../api/types';
import {
  clearStoredPaymentSession,
  clearStoredPaymentSessions,
  getStoredPaymentSession,
  normalizePaymentSession,
  PAYMENT_SESSIONS_KEY,
  paymentLinkMatchesOrder,
  savePaymentSession,
  updateStoredPaymentVerification,
} from '../utils/paymentSession';
import {
  lookupMissingProductNames,
  resetProductLookupState,
  uniqueOrderProductIds,
} from '../utils/orderItems';

function makeLink(overrides: Partial<PaymentLink> = {}): PaymentLink {
  return {
    order_id: 10,
    amount: 39.8,
    currency: 'BRL',
    payment_link: 'https://checkout.stripe.com/c/pay/cs_test_123',
    provider_payment_link_id: 'cs_test_123',
    ...overrides,
  };
}

describe('persistência local da sessão de pagamento', () => {
  it('salva, recupera e atualiza a verificação do pedido', () => {
    const saved = savePaymentSession(makeLink());
    expect(saved).toMatchObject({
      orderId: 10,
      providerPaymentLinkId: 'cs_test_123',
      paymentLink: 'https://checkout.stripe.com/c/pay/cs_test_123',
      amount: 39.8,
      currency: 'BRL',
    });
    expect(getStoredPaymentSession(10)).toEqual(saved);
    expect(getStoredPaymentSession(999)).toBeNull();

    const updated = updateStoredPaymentVerification(10, {
      payment_status: 'PAID',
      order_status: 'CONFIRMED',
      payment_id: 'pi_123',
    });
    expect(updated?.lastVerification).toMatchObject({
      paymentStatus: 'PAID',
      orderStatus: 'CONFIRMED',
      paymentId: 'pi_123',
    });
    expect(updated?.providerPaymentLinkId).toBe('cs_test_123');
    expect(updateStoredPaymentVerification(999, {
      payment_status: 'PAID',
      order_status: 'CONFIRMED',
      payment_id: 'pi_x',
    })).toBeNull();

    savePaymentSession(makeLink({ provider_payment_link_id: 'cs_new', amount: 40 }));
    const resaved = getStoredPaymentSession(10);
    expect(resaved?.providerPaymentLinkId).toBe('cs_new');
    expect(resaved?.lastVerification?.paymentId).toBe('pi_123');

    clearStoredPaymentSession(10);
    expect(getStoredPaymentSession(10)).toBeNull();
  });

  it('rejeita links inválidos em vez de gravar URL insegura', () => {
    expect(() =>
      savePaymentSession(makeLink({ payment_link: 'javascript:alert(1)' })),
    ).toThrow(/inválido/i);
    expect(() =>
      savePaymentSession(makeLink({ payment_link: 'ftp://exemplo.com/link' })),
    ).toThrow(/inválido/i);
    expect(() =>
      savePaymentSession(makeLink({ provider_payment_link_id: '   ' })),
    ).toThrow(/inválido/i);
    expect(() => savePaymentSession(makeLink({ order_id: 0 }))).toThrow(/inválido/i);
    expect(() => savePaymentSession(makeLink({ payment_link: 'http://checkout.stripe.com/c/pay/cs_1' }))).toThrow(/inválido/i);
    expect(() =>
      savePaymentSession(makeLink({ payment_link: 'https://checkout.stripe.com.evil.example/c/pay/cs_1' })),
    ).toThrow(/inválido/i);
    expect(() =>
      savePaymentSession(makeLink({ payment_link: 'https://checkout.stripe.com@evil.example/c/pay/cs_1' })),
    ).toThrow(/inválido/i);
    expect(() =>
      savePaymentSession(makeLink({ payment_link: 'https://checkout.stripe.com:8443/c/pay/cs_1' })),
    ).toThrow(/inválido/i);
    expect(() =>
      savePaymentSession(makeLink({ payment_link: 'https://evil.example/checkout.stripe.com/c/pay/cs_1' })),
    ).toThrow(/inválido/i);
    expect(getStoredPaymentSession(10)).toBeNull();
  });

  it('confere vínculo do link com pedido, valor e moeda oficiais', () => {
    const order = makeOrder({ id: 10, total: 39.8 });
    expect(paymentLinkMatchesOrder(makeLink(), order)).toBe(true);
    expect(paymentLinkMatchesOrder(makeLink({ order_id: 11 }), order)).toBe(false);
    expect(paymentLinkMatchesOrder(makeLink({ amount: 39.81 }), order)).toBe(false);
    expect(paymentLinkMatchesOrder(makeLink({ currency: 'USD' }), order)).toBe(false);
  });

  it('remove todas as sessões locais no logout explícito', () => {
    savePaymentSession(makeLink({ order_id: 10 }));
    savePaymentSession(makeLink({ order_id: 11, provider_payment_link_id: 'cs_11' }));
    expect(getStoredPaymentSession(10)).not.toBeNull();
    expect(getStoredPaymentSession(11)).not.toBeNull();
    clearStoredPaymentSessions();
    expect(getStoredPaymentSession(10)).toBeNull();
    expect(getStoredPaymentSession(11)).toBeNull();
  });

  it('ignora armazenamento corrompido ou com versão desconhecida', () => {
    localStorage.setItem(PAYMENT_SESSIONS_KEY, '{quebrado');
    expect(getStoredPaymentSession(10)).toBeNull();

    localStorage.setItem(
      PAYMENT_SESSIONS_KEY,
      JSON.stringify({ version: 2, sessions: { '10': makeLink() } }),
    );
    expect(getStoredPaymentSession(10)).toBeNull();

    localStorage.setItem(
      PAYMENT_SESSIONS_KEY,
      JSON.stringify({
        version: 1,
        sessions: {
          '10': { orderId: 10, providerPaymentLinkId: '', paymentLink: 'https://x' },
          '11': {
            orderId: 11,
            providerPaymentLinkId: 'cs_11',
            paymentLink: 'https://checkout.stripe.com/11',
            amount: 10,
            currency: 'BRL',
            savedAt: 100,
          },
        },
      }),
    );
    expect(getStoredPaymentSession(10)).toBeNull();
    expect(getStoredPaymentSession(11)?.providerPaymentLinkId).toBe('cs_11');
  });

  it('mantém no máximo 20 sessões, descartando as mais antigas', () => {
    let now = 1000;
    vi.spyOn(Date, 'now').mockImplementation(() => {
      now += 1;
      return now;
    });
    for (let orderId = 1; orderId <= 22; orderId += 1) {
      savePaymentSession(makeLink({ order_id: orderId, provider_payment_link_id: `cs_${orderId}` }));
    }
    expect(getStoredPaymentSession(1)).toBeNull();
    expect(getStoredPaymentSession(2)).toBeNull();
    expect(getStoredPaymentSession(3)?.providerPaymentLinkId).toBe('cs_3');
    expect(getStoredPaymentSession(22)?.providerPaymentLinkId).toBe('cs_22');

    const payload = JSON.parse(localStorage.getItem(PAYMENT_SESSIONS_KEY) ?? '{}') as {
      sessions?: Record<string, unknown>;
    };
    expect(Object.keys(payload.sessions ?? {})).toHaveLength(20);
  });

  it('normaliza sessões com campos opcionais válidos', () => {
    const normalized = normalizePaymentSession({
      orderId: 5,
      providerPaymentLinkId: 'cs_5',
      paymentLink: 'https://checkout.stripe.com/5',
      amount: 10,
      currency: 'BRL',
      savedAt: 123,
      lastVerification: {
        paymentStatus: 'PAID',
        orderStatus: 'CONFIRMED',
        paymentId: 'pi_5',
        checkedAt: 456,
      },
    });
    expect(normalized?.lastVerification?.paymentStatus).toBe('PAID');
    expect(normalizePaymentSession({ ...normalized, amount: -1 })).toBeNull();
  });
});

describe('resolução de itens de pedido', () => {
  it('deduplica ids de produtos preservando a ordem', () => {
    const order = makeOrder({
      items: [
        { product_id: 3, quantity: 1, unit_price: 10 },
        { product_id: 1, quantity: 2, unit_price: 5 },
        { product_id: 3, quantity: 4, unit_price: 10 },
      ],
    });
    expect(uniqueOrderProductIds(order.items)).toEqual([3, 1]);
  });

  it('limita as consultas extras e para imediatamente em 429 com cooldown', async () => {
    resetProductLookupState();
    const { getProductById } = await import('../api/products');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: 'rate limit' }), { status: 429 }),
    );
    const result = await lookupMissingProductNames([1, 2, 3], 4);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(result.attemptedIds).toEqual([1]);
    expect(result.blocked).toBe(true);
    expect(result.warning).toContain('Muitas requisições');
    expect(result.names).toEqual({});
    expect(typeof getProductById).toBe('function');

    const cooled = await lookupMissingProductNames([4], 4);
    expect(cooled.blocked).toBe(true);
    expect(cooled.attemptedIds).toEqual([]);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    resetProductLookupState();
  });

  it('não repete consulta de produto removido (404) e segue para o próximo', async () => {
    resetProductLookupState();
    const fetchSpy = mockFetch((url) => {
      if (url.endsWith('/products/91')) return errorResponse(404, 'product not found');
      return jsonResponse({ id: 92, name: 'Produto 92', price: 10, description: null, is_active: true, created_at: '2026-01-01T00:00:00Z' });
    });
    const result = await lookupMissingProductNames([91, 92], 4);
    expect(result.names[92]).toBe('Produto 92');
    expect(result.blocked).toBe(false);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    const again = await lookupMissingProductNames([91], 4);
    expect(again.attemptedIds).toEqual([91]);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    resetProductLookupState();
  });
});
