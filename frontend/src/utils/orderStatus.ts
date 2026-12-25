import type { Order } from '../api/types';

export interface StatusDisplay {
  label: string;
  tone: string;
}

const ORDER_STATUS_MAP: Record<string, StatusDisplay> = {
  PENDING: { label: 'Pedido pendente', tone: 'badge--pending' },
  CONFIRMED: { label: 'Pedido confirmado', tone: 'badge--confirmed' },
  CANCELLED: { label: 'Pedido cancelado', tone: 'badge--cancelled' },
};

const PAYMENT_STATUS_MAP: Record<string, StatusDisplay> = {
  PENDING: { label: 'Pagamento pendente', tone: 'badge--pending' },
  PAID: { label: 'Pagamento confirmado', tone: 'badge--paid' },
  FAILED: { label: 'Pagamento não concluído', tone: 'badge--failed' },
};

function fallback(raw: string): StatusDisplay {
  const label = raw.trim();
  return {
    label: label === '' ? 'Estado desconhecido' : label,
    tone: 'badge--neutral',
  };
}

export function orderStatusDisplay(status: string): StatusDisplay {
  return ORDER_STATUS_MAP[status] ?? fallback(status);
}

export function paymentStatusDisplay(status: string): StatusDisplay {
  return PAYMENT_STATUS_MAP[status] ?? fallback(status);
}

/** O pedido aceita novo link/verificação enquanto pendente e não pago. */
export function isOrderAwaitingPayment(order: Pick<Order, 'status' | 'payment_status'>): boolean {
  return order.status === 'PENDING' && order.payment_status !== 'PAID';
}

export function isPaymentConfirmed(order: Pick<Order, 'payment_status'>): boolean {
  return order.payment_status === 'PAID';
}
