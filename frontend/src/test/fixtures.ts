import { vi } from 'vitest';
import type { Order, OrderItem, Product, User } from '../api/types';

export function jsonResponse(
  data: unknown,
  options: { status?: number; headers?: Record<string, string> } = {},
): Response {
  const status = options.status ?? 200;
  const headerMap = new Map(
    Object.entries(options.headers ?? {}).map(([key, value]) => [key.toLowerCase(), String(value)]),
  );
  const body = data === undefined ? '' : JSON.stringify(data);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (name: string) => headerMap.get(name.toLowerCase()) ?? null,
    },
    text: async () => body,
  } as unknown as Response;
}

export function errorResponse(status: number, detail: unknown): Response {
  return jsonResponse({ detail }, { status });
}

export function mockFetch(
  handler: (url: string, init: RequestInit | undefined) => Response | Promise<Response>,
) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    return handler(url, init);
  });
}

export function headerValue(init: RequestInit | undefined, name: string): string | null {
  const headers = init?.headers;
  if (!headers || Array.isArray(headers)) return null;
  const record = headers as Record<string, string>;
  const key = Object.keys(record).find((item) => item.toLowerCase() === name.toLowerCase());
  return key ? (record[key] ?? null) : null;
}

export function requestBody(init: RequestInit | undefined): unknown {
  if (typeof init?.body !== 'string') return null;
  try {
    return JSON.parse(init.body) as unknown;
  } catch {
    return init.body;
  }
}

export function makeToken(expiresInSeconds = 3600): string {
  const encode = (value: unknown) =>
    window
      .btoa(JSON.stringify(value))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({
    sub: '1',
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
  })}.assinatura`;
}

export function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    full_name: 'Ana Aventureira',
    email: 'ana@example.com',
    role: 'user',
    ...overrides,
  };
}

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    name: 'Espada de Cobre',
    description: 'Uma lâmina simples e confiável para quem está começando.',
    price: 19.9,
    is_active: true,
    created_at: '2026-01-10T12:00:00Z',
    ...overrides,
  };
}

export function makeOrderItem(overrides: Partial<OrderItem> = {}): OrderItem {
  return {
    product_id: 1,
    quantity: 1,
    unit_price: 19.9,
    ...overrides,
  };
}

export function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 10,
    user_id: 1,
    status: 'PENDING',
    payment_status: 'PENDING',
    total: 39.8,
    created_at: '2026-01-10T12:00:00Z',
    items: [makeOrderItem({ quantity: 2 })],
    ...overrides,
  };
}
