import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  buildApiError,
  fieldLabel,
  messageForStatus,
  translateDetail,
} from '../api/errors';
import {
  API_ROOT,
  apiDelete,
  apiGet,
  apiGetWithResponse,
  apiPatch,
  apiPost,
  apiPostForm,
  clearInFlightGets,
  setUnauthorizedHandler,
} from '../api/client';
import { loginUser, registerUser } from '../api/auth';
import { createOrder } from '../api/orders';
import { createPaymentLink, verifyPayment } from '../api/payments';
import { tokenStore } from '../api/token';
import { apiOriginForCsp, resolveApiRoot } from '../utils/apiUrl';
import type { Order, PaymentLink, User } from '../api/types';
import {
  errorResponse,
  headerValue,
  jsonResponse,
  makeToken,
  makeUser,
  mockFetch,
  requestBody,
} from './fixtures';

describe('erros da API e traduções', () => {
  it('traduz detalhes conhecidos, padrões de produto e limites de pagamento', () => {
    expect(translateDetail('invalid credentials')).toBe('E-mail ou senha incorretos.');
    expect(translateDetail('admin access required')).toContain('administradores');
    expect(translateDetail('product 12 is not available')).toContain('não está mais disponível');
    expect(translateDetail('product 99 not found')).toContain('não existe mais no catálogo');
    expect(translateDetail('payment link expired or cancelled')).toContain('expirou');
    expect(translateDetail('payment not completed')).toContain('ainda não foi concluído');
    expect(translateDetail('payment is being processed')).toContain('processamento');
    expect(translateDetail('order is already paid')).toBe('Este pedido já foi pago.');
    expect(translateDetail('payment not found')).toBe(
      'Nenhum pagamento registrado para este pedido.',
    );
    expect(translateDetail('detalhe desconhecido')).toBeNull();
    expect(translateDetail('  ')).toBeNull();
  });

  it('traduz erros de validação Pydantic e associa mensagens aos campos', () => {
    const error = buildApiError(422, {
      detail: [
        { loc: ['body', 'name'], msg: 'Field required' },
        { loc: ['body', 'price'], msg: 'Input should be greater than 0' },
        { loc: ['body', 'description'], msg: 'String should have at most 2000 characters' },
      ],
    });
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(422);
    expect(error.message).toBe('Campo obrigatório.');
    expect(error.fieldErrors).toMatchObject({
      name: 'Campo obrigatório.',
      price: 'Deve ser maior que zero.',
      description: 'Use no máximo 2000 caracteres.',
    });
    expect(error.rawMessage).toBeNull();
  });

  it('usa mensagens de status e ignora detalhe em 429', () => {
    const rateLimited = buildApiError(429, { detail: 'Rate limit exceeded' });
    expect(rateLimited.status).toBe(429);
    expect(rateLimited.isRateLimited).toBe(true);
    expect(rateLimited.message).toBe(messageForStatus(429));
    expect(rateLimited.message).toContain('Muitas requisições');
    expect(buildApiError(502, {}).message).toContain('serviço de pagamento');
    expect(buildApiError(409, { detail: 'email already registered' }).message).toBe(
      'Este e-mail já está cadastrado.',
    );
    expect(buildApiError(400, { detail: 'payment not completed' }).rawMessage).toBe(
      'payment not completed',
    );
    expect(buildApiError(500, {}).message).toContain('problema inesperado');
    expect(fieldLabel('full_name')).toBe('nome completo');
    expect(fieldLabel('campo_novo')).toBe('campo_novo');
  });
});


describe('configuração segura da URL da API', () => {
  it('normaliza origens HTTP(S) e caminhos relativos', () => {
    expect(resolveApiRoot('http://localhost:8000')).toBe('http://localhost:8000/api/v1');
    expect(resolveApiRoot('https://api.exemplo.com/')).toBe('https://api.exemplo.com/api/v1');
    expect(resolveApiRoot('https://api.exemplo.com/api/v1/')).toBe(
      'https://api.exemplo.com/api/v1',
    );
    expect(resolveApiRoot('/api', 'http://localhost:5173')).toBe(
      'http://localhost:5173/api/api/v1',
    );
    expect(resolveApiRoot(undefined)).toBe('http://localhost:8000/api/v1');
    expect(apiOriginForCsp('/', 'http://localhost:5173')).toBe("'self'");
    expect(apiOriginForCsp('https://api.exemplo.com/api')).toBe('https://api.exemplo.com');
  });

  it('rejeita esquemas, credenciais e partes inesperadas na URL', () => {
    for (const value of [
      'javascript:alert(1)',
      'ftp://api.exemplo.com',
      'https://usuario:senha@api.exemplo.com',
      'https://api.exemplo.com?token=1',
      'https://api.exemplo.com#trecho',
      '//api.exemplo.com',
      'não é url',
    ]) {
      expect(() => resolveApiRoot(value)).toThrow(/VITE_API_URL inválida/);
    }
  });
});

describe('cliente HTTP', () => {
  it('envia requisições autenticadas com token e corpo JSON', async () => {
    const token = makeToken();
    tokenStore.set(token);
    const fetchSpy = mockFetch(() => jsonResponse({ id: 10 } as Order));
    const order = await createOrder({ items: [{ product_id: 1, quantity: 2 }] });
    expect(order).toEqual({ id: 10 });
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe(`${API_ROOT}/orders`);
    expect(init?.method).toBe('POST');
    expect(headerValue(init, 'Authorization')).toBe(`Bearer ${token}`);
    expect(headerValue(init, 'Content-Type')).toBe('application/json');
    expect(requestBody(init)).toEqual({ items: [{ product_id: 1, quantity: 2 }] });
  });

  it('codifica login como formulário e não envia token', async () => {
    tokenStore.set(makeToken());
    const token = makeToken(600);
    const fetchSpy = mockFetch(() =>
      jsonResponse({ access_token: token, token_type: 'bearer' }),
    );
    const response = await loginUser('ana@example.com', 'segredo123');
    expect(response.access_token).toBe(token);
    const [, init] = fetchSpy.mock.calls[0]!;
    expect(init?.method).toBe('POST');
    expect(headerValue(init, 'Authorization')).toBeNull();
    expect(headerValue(init, 'Content-Type')).toBe('application/x-www-form-urlencoded');
    expect(init?.body).toBe('username=ana%40example.com&password=segredo123');
  });

  it('registra usuário sem autenticação e envia payload JSON', async () => {
    const user = makeUser();
    const fetchSpy = mockFetch(() => jsonResponse(user, { status: 201 }));
    const created = await registerUser({
      full_name: 'Ana Aventureira',
      email: 'ana@example.com',
      password: 'segredo123',
    });
    expect(created).toEqual(user);
    const [, init] = fetchSpy.mock.calls[0]!;
    expect(headerValue(init, 'Authorization')).toBeNull();
    expect(headerValue(init, 'Content-Type')).toBe('application/json');
  });

  it('deduplica GETs simultâneos idênticos e limpa após finalizar', async () => {
    tokenStore.set(makeToken());
    const fetchSpy = mockFetch(() => jsonResponse(makeUser()));
    const [first, second] = await Promise.all([
      apiGet<User>('/users/me', { auth: true }),
      apiGet<User>('/users/me', { auth: true }),
    ]);
    expect(first).toEqual(second);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    await apiGet<User>('/users/me', { auth: true });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('compartilha a deduplicação entre apiGet e apiGetWithResponse e permite limpar em voo', async () => {
    const fetchSpy = mockFetch(() => jsonResponse(makeUser()));
    const [first, second] = await Promise.all([
      apiGet<User>('/users/me'),
      apiGetWithResponse<User>('/users/me').then((result) => result.data),
    ]);
    expect(first).toEqual(second);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    clearInFlightGets();
    await apiGet<User>('/users/me');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('diferencia GETs anônimos e autenticados e limpa após finalizar', async () => {
    const fetchSpy = mockFetch(() => jsonResponse(makeUser()));
    await Promise.all([apiGet<User>('/users/me'), apiGet<User>('/users/me')]);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    tokenStore.set(makeToken());
    await apiGet<User>('/users/me', { auth: true });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('traduz erro 401 autenticado e avisa o handler global', async () => {
    tokenStore.set(makeToken());
    mockFetch(() => errorResponse(401, 'invalid or expired token'));
    const handler = vi.fn();
    const unsubscribe = setUnauthorizedHandler(handler);
    try {
      await expect(apiGet('/users/me', { auth: true })).rejects.toMatchObject({
        status: 401,
        message: 'Sua sessão expirou. Entre novamente.',
        isUnauthorized: true,
      });
      expect(handler).toHaveBeenCalledTimes(1);
    } finally {
      unsubscribe();
    }
  });

  it('não chama handler de 401 em rota pública', async () => {
    mockFetch(() => errorResponse(401, 'invalid credentials'));
    const handler = vi.fn();
    const unsubscribe = setUnauthorizedHandler(handler);
    try {
      await expect(apiPostForm('/users/auth/token', new URLSearchParams())).rejects.toMatchObject({
        status: 401,
        message: 'E-mail ou senha incorretos.',
      });
      expect(handler).not.toHaveBeenCalled();
    } finally {
      unsubscribe();
    }
  });

  it('traduz falha de rede, timeout e resposta inválida', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    fetchSpy.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(apiGet('/products')).rejects.toMatchObject({
      status: 0,
      isNetworkError: true,
      rawMessage: 'network',
    });

    fetchSpy.mockRejectedValueOnce(new DOMException('Aborted', 'AbortError'));
    await expect(apiGet('/products')).rejects.toMatchObject({
      status: 0,
      rawMessage: 'timeout',
      message: 'O servidor demorou para responder. Tente novamente.',
    });

    const controller = new AbortController();
    controller.abort();
    fetchSpy.mockRejectedValueOnce(new DOMException('Aborted', 'AbortError'));
    await expect(apiGet('/products', { signal: controller.signal })).rejects.toMatchObject({
      status: 0,
      rawMessage: 'aborted',
      message: 'Requisição cancelada.',
    });

    fetchSpy.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => null },
      text: async () => '<html>não é json</html>',
    } as unknown as Response);
    await expect(apiGet('/products')).rejects.toMatchObject({
      status: 0,
      message: 'O servidor devolveu uma resposta inesperada. Tente novamente.',
    });
  });

  it('suporta 204 sem corpo e PATCH/DELETE autenticados', async () => {
    tokenStore.set(makeToken());
    const fetchSpy = mockFetch(() => jsonResponse(undefined, { status: 204 }));
    await expect(apiDelete('/products/1')).resolves.toBeUndefined();
    await expect(apiPatch('/products/1', { price: 10 })).resolves.toBeUndefined();
    expect(fetchSpy.mock.calls[0]![1]?.method).toBe('DELETE');
    expect(fetchSpy.mock.calls[1]![1]?.method).toBe('PATCH');
    expect(headerValue(fetchSpy.mock.calls[1]![1], 'Authorization')).toMatch(/^Bearer /);
  });

  it('envia payloads de pagamento e verificação com autenticação', async () => {
    tokenStore.set(makeToken());
    const link: PaymentLink = {
      order_id: 10,
      amount: 39.8,
      currency: 'BRL',
      payment_link: 'https://checkout.stripe.com/c/pay/abc',
      provider_payment_link_id: 'plink_abc',
    };
    const fetchSpy = mockFetch((url) =>
      url.endsWith('/payments/verify')
        ? jsonResponse({ payment_status: 'PAID', order_status: 'CONFIRMED', payment_id: 'pi_1' })
        : jsonResponse(link),
    );
    await expect(createPaymentLink(10)).resolves.toEqual(link);
    await expect(verifyPayment(10, 'plink_abc')).resolves.toMatchObject({ payment_status: 'PAID' });
    expect(fetchSpy.mock.calls[0]![0]).toBe(`${API_ROOT}/payments/create-link`);
    expect(requestBody(fetchSpy.mock.calls[0]![1])).toEqual({ order_id: 10 });
    expect(fetchSpy.mock.calls[1]![0]).toBe(`${API_ROOT}/payments/verify`);
    expect(requestBody(fetchSpy.mock.calls[1]![1])).toEqual({
      order_id: 10,
      payment_id: 'plink_abc',
    });
  });

  it('usa apiPost com autenticação padrão', async () => {
    tokenStore.set(makeToken());
    const fetchSpy = mockFetch(() => jsonResponse({}));
    await apiPost('/qualquer', { ok: true }, { auth: true });
    expect(fetchSpy.mock.calls[0]![1]?.method).toBe('POST');
    expect(headerValue(fetchSpy.mock.calls[0]![1], 'Authorization')).toMatch(/^Bearer /);
  });
});
