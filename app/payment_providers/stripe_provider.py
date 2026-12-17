import logging
from typing import Any

import stripe

from app.payment_providers import (
    PaymentGatewayError,
    ProviderLinkResult,
    ProviderPaymentDetails,
)


logger = logging.getLogger(__name__)


class StripePaymentLink:
    """Provedor Stripe, isolando a API do gateway do resto da aplicação."""

    def __init__(self, api_key: str, webhook_secret: str | None) -> None:
        """Inicializa o provedor com as credenciais do Stripe.

        Args:
            api_key: Chave da API do Stripe.
            webhook_secret: Segredo usado para validar webhooks.
        """
        self._api_key = api_key
        self._webhook_secret = webhook_secret
        # Stripe usa uma variável global de módulo; setada por instância.
        stripe.api_key = api_key

    def create_payment_link(
        self,
        order_id: int,
        amount_cents: int,
        user_email: str,
        user_name: str,
    ) -> ProviderLinkResult:
        """Cria uma Checkout Session para o pedido.

        Args:
            order_id: Identificador do pedido.
            amount_cents: Valor cobrado em centavos.
            user_email: E-mail do cliente.
            user_name: Nome do cliente.

        Returns:
            URL e identificador da sessão criada.

        Raises:
            PaymentGatewayError: Quando o Stripe rejeita a criação.
        """
        from app.config import get_settings

        base_url = get_settings().base_url.rstrip("/")
        try:
            session = stripe.checkout.Session.create(
                mode="payment",
                customer_email=user_email,
                line_items=[
                    {
                        "price_data": {
                            "currency": "brl",
                            "product_data": {
                                "name": f"Order #{order_id}",
                                "description": f"payment for order #{order_id} by {user_name}",
                            },
                            # 1 real = 100 centavos
                            "unit_amount": amount_cents,
                        },
                        "quantity": 1,
                    }
                ],
                success_url=f"{base_url}/api/v1/payments/success",
                cancel_url=f"{base_url}/api/v1/payments/failed",
                metadata={"order_id": str(order_id)},
            )
        except stripe.StripeError as exc:
            # Log local sem expor stack trace na resposta HTTP.
            logger.exception("stripe checkout session creation failed")
            raise PaymentGatewayError("unable to create stripe payment link") from exc

        return ProviderLinkResult(
            payment_link=session.url or "",
            provider_payment_link_id=session.id,
        )

    def get_payment_details(self, payment_id: str) -> ProviderPaymentDetails:
        """Consulta uma Checkout Session e normaliza seus dados.

        Args:
            payment_id: Identificador da sessão.

        Returns:
            Dados normalizados do pagamento.

        Raises:
            PaymentGatewayError: Quando o Stripe não consegue consultar
                a sessão.
        """
        try:
            session = stripe.checkout.Session.retrieve(payment_id)
        except stripe.StripeError:
            logger.exception("failed to fetch stripe payment details")
            raise PaymentGatewayError("unable to fetch payment details") from None

        session_status = str(getattr(session, "status", "") or "")
        is_paid = session.payment_status == "paid"
        return ProviderPaymentDetails(
            payment_id=session.id,
            amount_cents=int(session.amount_total or 0),
            currency=str(session.currency or "").upper(),
            status=session_status or str(session.payment_status or ""),
            is_paid=is_paid,
            is_open=session_status == "open",
            is_terminal_unpaid=session_status == "expired",
            raw_payment_id=getattr(session, "payment_intent", None),
        )

    def verify_webhook_signature(self, payload: bytes, signature: str) -> dict[str, Any]:
        """Valida a assinatura e decodifica um webhook do Stripe.

        Args:
            payload: Corpo original enviado pelo Stripe.
            signature: Assinatura recebida no cabeçalho.

        Returns:
            Evento decodificado.

        Raises:
            PaymentGatewayError: Quando o segredo não está configurado ou
                a assinatura é inválida.
        """
        if not self._webhook_secret:
            raise PaymentGatewayError("stripe webhook secret not configured")
        try:
            event = stripe.Webhook.construct_event(
                payload, signature, self._webhook_secret
            )
        except Exception as exc:
            logger.warning("stripe webhook signature verification failed")
            raise PaymentGatewayError("invalid webhook signature") from exc
        return event
