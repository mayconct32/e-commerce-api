import { apiGet, apiPatch, apiPost, apiPostForm } from './client';
import { ApiError } from './errors';
import { isUsableAccessToken } from '../utils/jwt';
import type {
  AuthResponse,
  RegisterPayload,
  User,
  UserUpdatePayload,
} from './types';

export function registerUser(payload: RegisterPayload): Promise<User> {
  return apiPost<User>('/users', payload, { auth: false });
}

async function requireAuthResponse(request: Promise<AuthResponse>): Promise<AuthResponse> {
  const response = await request;
  const accessToken = response?.access_token;
  if (
    typeof accessToken !== 'string' ||
    !isUsableAccessToken(accessToken.trim())
  ) {
    throw new ApiError(0, 'O servidor devolveu uma sessão inválida. Tente novamente.');
  }
  return { ...response, access_token: accessToken.trim() };
}

export function loginUser(email: string, password: string): Promise<AuthResponse> {
  const form = new URLSearchParams({ username: email, password });
  return requireAuthResponse(apiPostForm<AuthResponse>('/users/auth/token', form, { auth: false }));
}

export function refreshAccessToken(): Promise<AuthResponse> {
  return requireAuthResponse(
    apiPost<AuthResponse>('/users/auth/refresh-token', undefined, { auth: true }),
  );
}

export function getMe(): Promise<User> {
  return apiGet<User>('/users/me', { auth: true });
}

export function updateUser(userId: number, payload: UserUpdatePayload): Promise<User> {
  return apiPatch<User>(`/users/${userId}`, payload, { auth: true });
}

export function listUsers(params: { skip?: number; limit?: number } = {}): Promise<User[]> {
  const skip = params.skip ?? 0;
  const limit = params.limit ?? 50;
  return apiGet<User[]>(`/users?skip=${skip}&limit=${limit}`, { auth: true });
}
