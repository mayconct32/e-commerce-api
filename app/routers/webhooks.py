import logging
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from starlette.concurrency import run_in_threadpool

from app.audit import log_audit
from app.dependencies import build_payment_webhook_service, get_providers
from app.enums import PaymentProviderEnum
from app.payment_providers import PaymentLinkProvider
from app.rate_limit import rate_limit
from app.services.payments import PaymentWebhookService


router = APIRouter(prefix="/api/v1/payments/webhooks", tags=["webhooks"])

SIGNATURE_HEADERS = {
    PaymentProviderEnum.STRIPE: "stripe-signature",
    PaymentProviderEnum.RAZORPAY: "x-razorpay-signature",
}

logger = logging.getLogger(__name__)


@router.post("/{provider}")
@rate_limit
async def payment_webhook(
    provider: PaymentProviderEnum,
    request: Request,
    service: PaymentWebhookService = Depends(build_payment_webhook_service),
    providers: dict[PaymentProviderEnum, PaymentLinkProvider] = Depends(get_providers),
) -> dict[str, str]:
    """Recebe e valida um webhook do provedor.

    Args:
        provider: Provedor que enviou o webhook.
        request: Requisição HTTP com o corpo original.
        service: Serviço responsável pelo processamento.
        providers: Provedores disponíveis por enumeração.

    Returns:
        Resultado do processamento do webhook.

    Raises:
        HTTPException: Quando o provedor não está configurado ou a
            assinatura é inválida.
    """
    provider_instance = providers.get(provider)
    if provider_instance is None:
        logger.error("payment_provider_unavailable provider=%s", provider.value)
        log_audit(
            "payment.webhook_unavailable",
            "external",
            provider=provider.value,
            reason="provider_unavailable",
        )
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="payment provider is not available",
        )

    payload = await request.body()
    signature = request.headers.get(SIGNATURE_HEADERS[provider], "")

    # A verificação acontece dentro do provedor (cada gateway tem seu
    # esquema de assinatura); erro -> 403, sem expor detalhes internos.
    try:
        event: dict[str, Any] = await run_in_threadpool(
            provider_instance.verify_webhook_signature, payload, signature
        )
    except Exception:
        logger.warning("webhook_signature_rejected provider=%s", provider.value)
        log_audit(
            "payment.webhook_signature_rejected",
            "external",
            provider=provider.value,
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="invalid webhook signature",
        ) from None

    return await service.handle_webhook(provider, event)
