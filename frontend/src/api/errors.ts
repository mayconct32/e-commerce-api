export type ApiFieldErrors = Record<string, string>;

interface ApiErrorOptions {
  detail?: unknown;
  fieldErrors?: ApiFieldErrors;
  rawMessage?: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly detail: unknown;
  readonly fieldErrors: ApiFieldErrors;
  readonly rawMessage: string | null;

  constructor(status: number, message: string, options: ApiErrorOptions = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = options.detail;
    this.fieldErrors = options.fieldErrors ?? {};
    this.rawMessage = options.rawMessage ?? null;
  }

  get isNetworkError(): boolean {
    return this.status === 0;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isRateLimited(): boolean {
    return this.status === 429;
  }
}

const DETAIL_TRANSLATIONS: Record<string, string> = {
  'invalid credentials': 'E-mail ou senha incorretos.',
  'invalid or expired token': 'Sua sessão expirou. Entre novamente.',
  'access denied': 'Você não tem permissão para acessar este recurso.',
  'admin access required': 'Esta área é restrita a administradores.',
  'email already registered': 'Este e-mail já está cadastrado.',
  'product not found': 'Produto não encontrado.',
  'order not found': 'Pedido não encontrado.',
  'user not found': 'Usuário não encontrado.',
  'payment not found': 'Nenhum pagamento registrado para este pedido.',
  'order is already paid': 'Este pedido já foi pago.',
  'payment link can be created for pending order':
    'Só é possível gerar pagamento para pedidos pendentes.',
  'payment is being processed':
    'O pagamento está em processamento. Aguarde um pouco e verifique novamente.',
  'payment not completed': 'O pagamento ainda não foi concluído.',
  'payment link expired or cancelled': 'O link de pagamento expirou ou foi cancelado.',
  'payment does not belong to this user': 'Este pagamento pertence a outro usuário.',
  'payment does not belong to this order': 'Este pagamento não pertence a este pedido.',
  'payment amount does not match order amount':
    'O valor pago não corresponde ao total do pedido.',
  'payment currency does not match order currency':
    'A moeda do pagamento não corresponde à moeda do pedido.',
  'payment provider is not available':
    'O provedor de pagamento (Stripe) não está disponível no momento.',
};

export function translateDetail(detail: string): string | null {
  const normalized = detail.trim();
  if (DETAIL_TRANSLATIONS[normalized]) return DETAIL_TRANSLATIONS[normalized] ?? null;
  if (/^product \d+ is not available$/.test(normalized)) {
    return 'Um dos produtos não está mais disponível no balcão.';
  }
  if (/^product \d+ not found$/.test(normalized)) {
    return 'Um dos produtos do saco não existe mais no catálogo. Revise o saco antes de confirmar.';
  }
  return null;
}

const FIELD_LABELS: Record<string, string> = {
  full_name: 'nome completo',
  email: 'e-mail',
  password: 'senha',
  name: 'nome',
  description: 'descrição',
  price: 'preço',
  items: 'itens',
  quantity: 'quantidade',
  product_id: 'produto',
  order_id: 'pedido',
  payment_id: 'pagamento',
  is_active: 'disponibilidade',
};

export function fieldLabel(field: string): string {
  return FIELD_LABELS[field] ?? field;
}

function translatePydanticMessage(message: string): string {
  if (message === 'Field required') return 'Campo obrigatório.';
  if (message.startsWith('Input should be greater than 0')) return 'Deve ser maior que zero.';
  if (/^Input should be greater than or equal to (\d+)/.test(message)) {
    return `Deve ser maior ou igual a ${message.match(/\d+/)?.[0] ?? ''}.`;
  }
  if (/^Input should be less than or equal to \d+/.test(message)) {
    return `Deve ser menor ou igual a ${message.match(/\d+/)?.[0] ?? ''}.`;
  }
  if (/email/i.test(message)) return 'Informe um e-mail válido.';
  const atLeast = message.match(/at least (\d+) character/);
  if (atLeast) return `Use pelo menos ${atLeast[1]} caracteres.`;
  const atMost = message.match(/at most (\d+) character/);
  if (atMost) return `Use no máximo ${atMost[1]} caracteres.`;
  if (/valid string|valid integer|valid number|valid boolean/i.test(message)) {
    return 'Valor inválido.';
  }
  return message;
}

interface ValidationIssue {
  loc?: unknown[];
  msg?: string;
}

function parseValidationErrors(detail: unknown): { fieldErrors: ApiFieldErrors; first: string | null } {
  if (!Array.isArray(detail)) return { fieldErrors: {}, first: null };
  const fieldErrors: ApiFieldErrors = {};
  let first: string | null = null;
  for (const issue of detail as ValidationIssue[]) {
    const loc = Array.isArray(issue.loc) ? issue.loc : [];
    const field = [...loc].reverse().find((part) => typeof part === 'string' && part !== 'body');
    const key = typeof field === 'string' ? field : 'form';
    const message = translatePydanticMessage(issue.msg ?? 'Valor inválido.');
    if (!fieldErrors[key]) fieldErrors[key] = message;
    if (!first) first = message;
  }
  return { fieldErrors, first };
}

export function messageForStatus(status: number): string {
  if (status === 0) return 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';
  if (status === 400) return 'Não foi possível concluir a operação.';
  if (status === 401) return 'Sua sessão expirou. Entre novamente.';
  if (status === 403) return 'Você não tem permissão para realizar esta ação.';
  if (status === 404) return 'Recurso não encontrado.';
  if (status === 409) return 'Já existe um registro com estes dados.';
  if (status === 422) return 'Verifique os campos informados e tente novamente.';
  if (status === 429) {
    return 'Muitas requisições em pouco tempo. Aguarde alguns segundos e tente novamente.';
  }
  if (status === 502) {
    return 'O serviço de pagamento não respondeu corretamente. Tente novamente em instantes.';
  }
  if (status >= 500) return 'O servidor encontrou um problema inesperado. Tente novamente.';
  return 'Não foi possível concluir a operação.';
}

export function buildApiError(status: number, payload: unknown): ApiError {
  let detail: unknown = null;
  let message = messageForStatus(status);
  let fieldErrors: ApiFieldErrors = {};

  if (payload && typeof payload === 'object' && 'detail' in payload) {
    detail = (payload as { detail: unknown }).detail;
    if (typeof detail === 'string') {
      message = translateDetail(detail) ?? message;
    } else if (Array.isArray(detail)) {
      const parsed = parseValidationErrors(detail);
      fieldErrors = parsed.fieldErrors;
      if (status === 422) {
        message = parsed.first ?? messageForStatus(422);
      } else if (parsed.first) {
        message = parsed.first;
      }
    }
  }

  if (status === 429) {
    message = messageForStatus(429);
  }

  return new ApiError(status, message, {
    detail,
    fieldErrors,
    rawMessage: typeof detail === 'string' ? detail : undefined,
  });
}
