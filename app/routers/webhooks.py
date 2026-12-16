import logging
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from starlette.concurrency import run_in_threadpool

from app.audit import log_audit
from app.dependencies import build_payment_webhook_service, get_payment_provider
from app.payment_providers import PROVIDER_NAME, PaymentLinkProvider
from app.rate_limit import rate_limit
from app.services.payments import PaymentWebhookService


router = APIRouter(prefix="/api/v1/payments/webhooks", tags=["webhooks"])

SIGNATURE_HEADER = "stripe-signature"

logger = logging.getLogger(__name__)


@router.post("/stripe")
@rate_limit
async def stripe_webhook(
    request: Request,
    service: PaymentWebhookService = Depends(build_payment_webhook_service),
    provider: PaymentLinkProvider | None = Depends(get_payment_provider),
) -> dict[str, str]:
    """Recebe e valida um webhook do Stripe.

    Args:
        request: Requisição HTTP com o corpo original.
        service: Serviço responsável pelo processamento.
        provider: Provedor de pagamento configurado.

    Returns:
        Resultado do processamento do webhook.

    Raises:
        HTTPException: Quando o provedor não está configurado ou a
            assinatura é inválida.
    """
    if provider is None:
        logger.error("payment_provider_unavailable provider=%s", PROVIDER_NAME)
        log_audit(
            "payment.webhook_unavailable",
            "external",
            provider=PROVIDER_NAME,
            reason="provider_unavailable",
        )
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="payment provider is not available",
        )

    payload = await request.body()
    signature = request.headers.get(SIGNATURE_HEADER, "")

    # A verificação acontece dentro do provedor; erro -> 403, sem expor
    # detalhes internos.
    try:
        event: dict[str, Any] = await run_in_threadpool(
            provider.verify_webhook_signature, payload, signature
        )
    except Exception:
        logger.warning("webhook_signature_rejected provider=%s", PROVIDER_NAME)
        log_audit(
            "payment.webhook_signature_rejected",
            "external",
            provider=PROVIDER_NAME,
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="invalid webhook signature",
        ) from None

    return await service.handle_webhook(event)
