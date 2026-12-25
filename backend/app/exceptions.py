class DomainError(Exception):
    """Base para todas as exceções de domínio.

    A mensagem é diretamente apropriada para exposição ao cliente em
    formato de resposta de erro: não deve conter detalhes internos
    (stack traces, segredos, identificadores internos do gateway).
    """


class NotFoundError(DomainError):
    """Recurso solicitado não existe (ou está fora do escopo do autor)."""


class ConflictError(DomainError):
    """Estado atual do recurso conflita com a operação solicitada."""


class AuthenticationError(DomainError):
    """Credenciais ausentes, inválidas ou expiradas."""


class AccessDeniedError(DomainError):
    """Recurso existente, porém sem permissão para esta operação/auth."""


class InvalidOperationError(DomainError):
    """Operação válida, porém recusada pelas regras de negócio."""


class PaymentProviderUnavailableError(DomainError):
    """Provedor de pagamento indisponível ou com falha de comunicação.

    Erro do ambiente/dependência externa, não do cliente; lança-se no
    lugar de qualquer PaymentGatewayError capturado dos gateways.
    """
