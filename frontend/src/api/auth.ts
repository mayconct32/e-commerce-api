import { apiGet, apiPatch, apiPost, apiPostForm } from './client';
import type {
  AuthResponse,
  RegisterPayload,
  User,
  UserUpdatePayload,
} from './types';

export function registerUser(payload: RegisterPayload): Promise<User> {
  return apiPost<User>('/users', payload, { auth: false });
}

export function loginUser(email: string, password: string): Promise<AuthResponse> {
  const form = new URLSearchParams({ username: email, password });
  return apiPostForm<AuthResponse>('/users/auth/token', form, { auth: false });
}

export function refreshAccessToken(): Promise<AuthResponse> {
  return apiPost<AuthResponse>('/users/auth/refresh-token', undefined, { auth: true });
}

export function getMe(): Promise<User> {
  return apiGet<User>('/users/me', { auth: true });
}

export function getUser(userId: number): Promise<User> {
  return apiGet<User>(`/users/${userId}`, { auth: true });
}

export function updateUser(userId: number, payload: UserUpdatePayload): Promise<User> {
  return apiPatch<User>(`/users/${userId}`, payload, { auth: true });
}

export function listUsers(params: { skip?: number; limit?: number } = {}): Promise<User[]> {
  const skip = params.skip ?? 0;
  const limit = params.limit ?? 50;
  return apiGet<User[]>(`/users?skip=${skip}&limit=${limit}`, { auth: true });
}
