from fastapi import APIRouter, Depends, Request

from app.dependencies import (
    build_payment_link_service,
    build_payment_verification_service,
    get_current_user,
)
from app.models.user import User
from app.rate_limit import rate_limit
from app.services.payments import (
    PaymentLinkService,
    PaymentVerificationService,
)
from app.schemas.payments import (
    CreatePaymentLinkRequest,
    PaymentLinkResponse,
    PaymentVerifyResponse,
    VerifyPaymentRequest,
)


router = APIRouter(prefix="/api/v1/payments", tags=["payments"])


@router.post("/create-link", response_model=PaymentLinkResponse)
@rate_limit
async def create_payment(
    request: Request,
    payload: CreatePaymentLinkRequest,
    current_user: User = Depends(get_current_user),
    service: PaymentLinkService = Depends(build_payment_link_service),
) -> PaymentLinkResponse:
    """Cria (ou reutiliza) o link de pagamento de um pedido.

    Idempotente por (pedido, provedor): pedir o mesmo pagamento
    novamente devolve o link já existente, sem nova cobrança.
    """
    return await service.create_payment(current_user, payload)


@router.post("/verify", response_model=PaymentVerifyResponse)
@rate_limit
async def verify_payment(
    request: Request,
    payload: VerifyPaymentRequest,
    current_user: User = Depends(get_current_user),
    service: PaymentVerificationService = Depends(
        build_payment_verification_service
    ),
) -> PaymentVerifyResponse:
    """Confirmação solicitada na volta do gateway (URL de retorno).

    A validação real é feita contra o gateway (consulta direta), e os
    valores são comparados com o registrado no servidor. O webhook
    também pode confirmar o pagamento, de forma independente.
    """
    return await service.verify_payment(current_user, payload)


@router.get("/success")
@rate_limit
async def payment_success(request: Request) -> dict[str, str]:
    """Callback de sucesso da URL do gateway.

    Endpoint informativo: a confirmação oficial do pagamento acontece
    via POST /payments/verify ou webhook assinado, nunca por esta URL.
    """
    return {"message": "payment received; completion will be confirmed by validation"}


@router.get("/failed")
@rate_limit
async def payment_failed(request: Request) -> dict[str, str]:
    """Callback de falha/cancelamento da URL do gateway."""
    return {"message": "payment was not completed"}
