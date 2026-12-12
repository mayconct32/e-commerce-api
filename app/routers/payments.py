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
    """Cria ou reutiliza o link de pagamento de um pedido.

    Args:
        request: Requisição HTTP recebida.
        payload: Pedido e provedor usados na criação.
        current_user: Usuário dono do pedido.
        service: Serviço responsável pela criação do link.

    Returns:
        Dados do link criado ou reutilizado.

    Raises:
        AccessDeniedError: Quando o usuário não pode acessar o pedido.
        InvalidOperationError: Quando o pedido não pode receber pagamento.
        NotFoundError: Quando o pedido não existe.
        PaymentProviderUnavailableError: Quando o gateway falha.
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
    """Verifica um pagamento na volta do gateway.

    Args:
        request: Requisição HTTP recebida.
        payload: Pedido, provedor e identificador consultados.
        current_user: Usuário dono do pedido.
        service: Serviço responsável pela verificação.

    Returns:
        Estado do pagamento e do pedido após a verificação.

    Raises:
        AccessDeniedError: Quando o usuário não pode acessar o pedido
            ou o pagamento pertence a outro usuário.
        InvalidOperationError: Quando os dados não correspondem ao
            pagamento registrado.
        NotFoundError: Quando o pagamento não existe.
        PaymentProviderUnavailableError: Quando o gateway falha.
    """
    return await service.verify_payment(current_user, payload)


@router.get("/success")
@rate_limit
async def payment_success(request: Request) -> dict[str, str]:
    """Retorna a mensagem de callback de sucesso.

    Args:
        request: Requisição HTTP recebida.

    Returns:
        Mensagem informativa sobre a confirmação do pagamento.
    """
    return {"message": "payment received; completion will be confirmed by validation"}


@router.get("/failed")
@rate_limit
async def payment_failed(request: Request) -> dict[str, str]:
    """Retorna a mensagem de callback de falha.

    Args:
        request: Requisição HTTP recebida.

    Returns:
        Mensagem informando que o pagamento não foi concluído.
    """
    return {"message": "payment was not completed"}
