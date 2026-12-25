import { apiPost } from './client';
import type { PaymentLink, PaymentVerification } from './types';

const PAYMENT_GATEWAY_TIMEOUT_MS = 30_000;

export function createPaymentLink(orderId: number): Promise<PaymentLink> {
  return apiPost<PaymentLink>(
    '/payments/create-link',
    { order_id: orderId },
    { auth: true, timeoutMs: PAYMENT_GATEWAY_TIMEOUT_MS },
  );
}

export function verifyPayment(orderId: number, paymentId: string): Promise<PaymentVerification> {
  return apiPost<PaymentVerification>(
    '/payments/verify',
    { order_id: orderId, payment_id: paymentId },
    { auth: true, timeoutMs: PAYMENT_GATEWAY_TIMEOUT_MS },
  );
}
