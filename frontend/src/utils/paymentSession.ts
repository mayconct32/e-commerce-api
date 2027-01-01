import { readStorage, removeStorage, writeStorage } from './storage';
import { toCents } from './format';
import type { PaymentLink, PaymentVerification } from '../api/types';

export const PAYMENT_SESSIONS_KEY = 'emporio.payments.v1';
export const PAYMENT_SESSIONS_VERSION = 1;
const MAX_STORED_SESSIONS = 20;

export interface StoredPaymentVerification {
  paymentStatus: string;
  orderStatus: string;
  paymentId: string;
  checkedAt: number;
}

export interface StoredPaymentSession {
  orderId: number;
  providerPaymentLinkId: string;
  paymentLink: string;
  amount: number;
  currency: string;
  savedAt: number;
  lastVerification?: StoredPaymentVerification;
}

interface PaymentSessionsPayload {
  version: number;
  sessions: Record<string, StoredPaymentSession>;
}

const PAYMENT_LINK_HOSTS = new Set(['checkout.stripe.com']);

/** Só aceita links HTTPS do Stripe Checkout, sem credenciais embutidas na URL. */
export function isSafePaymentUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return false;
    if (url.username !== '' || url.password !== '') return false;
    if (url.port !== '') return false;
    if (!PAYMENT_LINK_HOSTS.has(url.hostname.toLowerCase())) return false;
    return url.pathname.length > 1;
  } catch {
    return false;
  }
}

/** Confere se o link do provedor pertence ao pedido, ao valor e à moeda oficiais. */
export function paymentLinkMatchesOrder(
  link: Pick<PaymentLink, 'order_id' | 'amount' | 'currency'>,
  order: { id: number; total: number },
): boolean {
  return (
    link.order_id === order.id &&
    Number.isFinite(link.amount) &&
    toCents(link.amount) === toCents(order.total) &&
    link.currency.trim().toUpperCase() === 'BRL'
  );
}

export function storedSessionMatchesOrder(
  session: Pick<StoredPaymentSession, 'orderId' | 'amount' | 'currency'>,
  order: { id: number; total: number },
): boolean {
  return paymentLinkMatchesOrder(
    { order_id: session.orderId, amount: session.amount, currency: session.currency },
    order,
  );
}

function normalizeVerification(raw: unknown): StoredPaymentVerification | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const record = raw as Record<string, unknown>;
  const paymentStatus = record.paymentStatus;
  const orderStatus = record.orderStatus;
  const paymentId = record.paymentId;
  const checkedAt = record.checkedAt;
  if (
    typeof paymentStatus !== 'string' ||
    paymentStatus.trim() === '' ||
    typeof orderStatus !== 'string' ||
    orderStatus.trim() === '' ||
    typeof paymentId !== 'string' ||
    typeof checkedAt !== 'number' ||
    !Number.isFinite(checkedAt)
  ) {
    return undefined;
  }
  return {
    paymentStatus: paymentStatus.trim(),
    orderStatus: orderStatus.trim(),
    paymentId,
    checkedAt,
  };
}

export function normalizePaymentSession(raw: unknown): StoredPaymentSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  const orderId = record.orderId;
  const providerPaymentLinkId = record.providerPaymentLinkId;
  const paymentLink = record.paymentLink;
  const amount = record.amount;
  const currency = record.currency;
  const savedAt = record.savedAt;

  if (
    typeof orderId !== 'number' ||
    !Number.isInteger(orderId) ||
    orderId <= 0 ||
    typeof providerPaymentLinkId !== 'string' ||
    providerPaymentLinkId.trim() === '' ||
    typeof paymentLink !== 'string' ||
    !isSafePaymentUrl(paymentLink) ||
    typeof amount !== 'number' ||
    !Number.isFinite(amount) ||
    amount < 0 ||
    typeof currency !== 'string' ||
    currency.trim() === '' ||
    typeof savedAt !== 'number' ||
    !Number.isFinite(savedAt)
  ) {
    return null;
  }

  const lastVerification = normalizeVerification(record.lastVerification);
  return {
    orderId,
    providerPaymentLinkId: providerPaymentLinkId.trim(),
    paymentLink: paymentLink.trim(),
    amount,
    currency: currency.trim(),
    savedAt,
    ...(lastVerification ? { lastVerification } : {}),
  };
}

function loadSessions(): Record<string, StoredPaymentSession> {
  const raw = readStorage<unknown>(PAYMENT_SESSIONS_KEY, null);
  if (!raw || typeof raw !== 'object') return {};
  const record = raw as Partial<PaymentSessionsPayload>;
  if (record.version !== PAYMENT_SESSIONS_VERSION || !record.sessions) return {};
  if (typeof record.sessions !== 'object' || Array.isArray(record.sessions)) return {};

  const sessions: Record<string, StoredPaymentSession> = {};
  for (const rawSession of Object.values(record.sessions)) {
    const session = normalizePaymentSession(rawSession);
    if (!session) continue;
    sessions[String(session.orderId)] = session;
  }
  return sessions;
}

function persistSessions(sessions: Record<string, StoredPaymentSession>): void {
  const pruned = Object.values(sessions)
    .sort((a, b) => b.savedAt - a.savedAt)
    .slice(0, MAX_STORED_SESSIONS);
  const record: Record<string, StoredPaymentSession> = {};
  for (const session of pruned) {
    record[String(session.orderId)] = session;
  }
  const payload: PaymentSessionsPayload = {
    version: PAYMENT_SESSIONS_VERSION,
    sessions: record,
  };
  writeStorage(PAYMENT_SESSIONS_KEY, payload);
}

export function getStoredPaymentSession(orderId: number): StoredPaymentSession | null {
  return loadSessions()[String(orderId)] ?? null;
}

/**
 * Guarda localmente o link e o provider_payment_link_id do pedido.
 * Lança erro quando a resposta não contém um link seguro e identificável.
 */
export function savePaymentSession(link: PaymentLink): StoredPaymentSession {
  const existing = getStoredPaymentSession(link.order_id);
  const session = normalizePaymentSession({
    orderId: link.order_id,
    providerPaymentLinkId: link.provider_payment_link_id,
    paymentLink: link.payment_link,
    amount: link.amount,
    currency: link.currency,
    savedAt: Date.now(),
    ...(existing?.lastVerification ? { lastVerification: existing.lastVerification } : {}),
  });
  if (!session) {
    throw new Error(
      'O servidor devolveu um link de pagamento inválido. Tente novamente em instantes.',
    );
  }
  const sessions = loadSessions();
  sessions[String(session.orderId)] = session;
  persistSessions(sessions);
  return session;
}

export function updateStoredPaymentVerification(
  orderId: number,
  verification: Pick<PaymentVerification, 'payment_status' | 'order_status' | 'payment_id'>,
): StoredPaymentSession | null {
  const sessions = loadSessions();
  const existing = sessions[String(orderId)];
  if (!existing) return null;

  const updated: StoredPaymentSession = {
    ...existing,
    lastVerification: {
      paymentStatus: verification.payment_status,
      orderStatus: verification.order_status,
      paymentId: verification.payment_id,
      checkedAt: Date.now(),
    },
  };
  sessions[String(orderId)] = updated;
  persistSessions(sessions);
  return updated;
}

/** Remove apenas a sessão local do pedido (não afeta o servidor). */
export function clearStoredPaymentSession(orderId: number): void {
  const sessions = loadSessions();
  if (!(String(orderId) in sessions)) return;
  delete sessions[String(orderId)];
  persistSessions(sessions);
}

/** Remove todas as sessões de pagamento locais (logout explícito). */
export function clearStoredPaymentSessions(): void {
  removeStorage(PAYMENT_SESSIONS_KEY);
}
