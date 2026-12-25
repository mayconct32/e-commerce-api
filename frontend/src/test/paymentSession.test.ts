import { describe, expect, it, vi } from 'vitest';
import { makeOrder } from './fixtures';
import type { PaymentLink } from '../api/types';
import {
  clearStoredPaymentSession,
  getStoredPaymentSession,
  normalizePaymentSession,
  PAYMENT_SESSIONS_KEY,
  savePaymentSession,
  updateStoredPaymentVerification,
} from '../utils/paymentSession';
import { lookupMissingProductNames, uniqueOrderProductIds } from '../utils/orderItems';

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
    expect(getStoredPaymentSession(10)).toBeNull();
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

  it('limita as consultas extras e para imediatamente em 429', async () => {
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
  });
});
