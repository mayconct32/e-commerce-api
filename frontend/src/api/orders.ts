import { apiGet, apiPost } from './client';
import type { Order, OrderCreatePayload } from './types';

export function createOrder(payload: OrderCreatePayload): Promise<Order> {
  return apiPost<Order>('/orders', payload, { auth: true });
}

export function listOrders(params: { skip?: number; limit?: number } = {}): Promise<Order[]> {
  const skip = params.skip ?? 0;
  const limit = params.limit ?? 50;
  return apiGet<Order[]>(`/orders?skip=${skip}&limit=${limit}`, { auth: true });
}

export function getOrder(orderId: number): Promise<Order> {
  return apiGet<Order>(`/orders/${orderId}`, { auth: true });
}
