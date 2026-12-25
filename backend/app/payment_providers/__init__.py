from typing import Any, Protocol, TypedDict

from app.config import Settings


PROVIDER_NAME = "stripe"


class PaymentGatewayError(Exception):
    """Erro ao comunicar com o gateway externo.

    Detalhes internos (stack traces, corpo da resposta do provedor)
    não são expostos: o serviço traduz para HTTP 502 com mensagem
    genérica e registra o log completo fora da resposta HTTP.
    """


class ProviderLinkResult(TypedDict):
    """Dados retornados pela criação de um link de pagamento."""

    payment_link: str
    provider_payment_link_id: str


class ProviderPaymentDetails(TypedDict):
    """Estado de um pagamento no gateway.

    ``is_open`` indica que o link ainda pode ser reutilizado. Quando ele
    não está aberto nem pago, ``is_terminal_unpaid`` diferencia um link
    expirado/cancelado (que pode ser substituído) de um pagamento ainda
    em processamento (que não deve gerar uma nova cobrança).
    """

    payment_id: str
    amount_cents: int
    currency: str
    status: str
    is_paid: bool
    is_open: bool  # mostra se o link ainda é válido para pagamento e se pode ser reutilizado
    is_terminal_unpaid: bool  # identifica se terminou/expirou sem pagamento
    raw_payment_id: str | None


class PaymentLinkProvider(Protocol):
    """Provedor capaz de criar links de pagamento e verificar pagamentos.

    Implementado por ``StripePaymentLink``; os testes usam um fake que
    também satisfaz este protocolo.
    """

    def create_payment_link(
        self,
        order_id: int,
        amount_cents: int,
        user_email: str,
        user_name: str,
    ) -> ProviderLinkResult:
        """Cria o link de cobrança de um pedido.

        Args:
            order_id: Identificador do pedido.
            amount_cents: Valor cobrado em centavos.
            user_email: E-mail usado pelo gateway.
            user_name: Nome usado pelo gateway.

        Returns:
            URL e identificador do link criado.

        Raises:
            PaymentGatewayError: Quando o gateway não consegue criar o link.
        """
        ...

    def get_payment_details(self, payment_id: str) -> ProviderPaymentDetails:
        """Consulta e normaliza os dados de um pagamento.

        Args:
            payment_id: Identificador do link no gateway.

        Returns:
            Dados normalizados do pagamento.

        Raises:
            PaymentGatewayError: Quando o gateway não consegue consultar
                o pagamento.
        """
        ...

    def verify_webhook_signature(self, payload: bytes, signature: str) -> dict[str, Any]:
        """Valida a assinatura e decodifica um webhook.

        Args:
            payload: Corpo original enviado pelo gateway.
            signature: Assinatura recebida no cabeçalho.

        Returns:
            Evento decodificado.

        Raises:
            PaymentGatewayError: Quando a assinatura ou o conteúdo é inválido.
        """
        ...


def build_payment_provider(settings: Settings) -> PaymentLinkProvider | None:
    """Cria o provedor Stripe quando a API key está configurada.

    Args:
        settings: Configurações da aplicação.

    Returns:
        Instância de ``StripePaymentLink`` ou ``None`` quando o provedor
        não está configurado.
    """
    from app.payment_providers.stripe_provider import StripePaymentLink

    if not settings.stripe_api_key:
        return None
    return StripePaymentLink(
        api_key=settings.stripe_api_key,
        webhook_secret=settings.stripe_webhook_secret,
    )
