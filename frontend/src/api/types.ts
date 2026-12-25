export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
}

export interface UserUpdatePayload {
  full_name?: string;
  email?: string;
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  is_active: boolean;
  created_at: string;
}

export interface ProductCreatePayload {
  name: string;
  description: string | null;
  price: number;
}

export interface ProductUpdatePayload {
  name?: string;
  description?: string;
  price?: number;
  is_active?: boolean;
}

export interface OrderItem {
  product_id: number;
  quantity: number;
  unit_price: number;
}

export interface Order {
  id: number;
  user_id: number;
  status: string;
  payment_status: string;
  total: number;
  created_at: string;
  items: OrderItem[];
}

export interface OrderCreateItem {
  product_id: number;
  quantity: number;
}

export interface OrderCreatePayload {
  items: OrderCreateItem[];
}

export interface PaymentLink {
  order_id: number;
  amount: number;
  currency: string;
  payment_link: string;
  provider_payment_link_id: string;
}

export interface PaymentVerification {
  order_id: number;
  payment_status: string;
  order_status: string;
  payment_id: string;
}
