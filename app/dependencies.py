import logging

from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit import log_audit
from app.database import get_db
from app.enums import PaymentProviderEnum
from app.exceptions import AccessDeniedError
from app.models.user import User, UserRole
from app.payment_providers import PaymentLinkProvider
from app.services.orders import OrderService
from app.services.payments import (
    PaymentLinkService,
    PaymentVerificationService,
    PaymentWebhookService,
)
from app.services.products import ProductService
from app.services.users import UserService


logger = logging.getLogger(__name__)

# O token chega como Bearer no header Authorization; o endpoint de
# login correspondente é o /api/v1/users/auth/token (OAuth2PasswordBearer).
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/users/auth/token")


async def get_user_service(db: AsyncSession = Depends(get_db)) -> UserService:
    """Cria o serviço de usuários para a requisição.

    Args:
        db: Sessão assíncrona fornecida pelo FastAPI.

    Returns:
        Instância de UserService.
    """
    return UserService(db)


async def get_product_service(db: AsyncSession = Depends(get_db)) -> ProductService:
    """Cria o serviço de produtos para a requisição.

    Args:
        db: Sessão assíncrona fornecida pelo FastAPI.

    Returns:
        Instância de ProductService.
    """
    return ProductService(db)


async def get_order_service(db: AsyncSession = Depends(get_db)) -> OrderService:
    """Cria o serviço de pedidos para a requisição.

    Args:
        db: Sessão assíncrona fornecida pelo FastAPI.

    Returns:
        Instância de OrderService.
    """
    return OrderService(db)


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Recupera o usuário autenticado pelo token Bearer.

    Args:
        token: Token Bearer enviado na requisição.
        db: Sessão assíncrona fornecida pelo FastAPI.

    Returns:
        Usuário autenticado.

    Raises:
        AuthenticationError: Quando o token é inválido ou o usuário
            não existe.
    """
    return await UserService(db).require_user(token)


async def get_current_admin(current_user: User = Depends(get_current_user)) -> User:
    """Verifica se o usuário autenticado é administrador.

    Args:
        current_user: Usuário autenticado.

    Returns:
        Usuário administrador.

    Raises:
        AccessDeniedError: Quando o usuário não é administrador.
    """
    if current_user.role != UserRole.ADMIN:
        logger.warning("admin_access_denied user_id=%s", current_user.id)
        log_audit("admin.access_denied", current_user.id)
        raise AccessDeniedError("admin access required")
    return current_user


def get_providers() -> dict[PaymentProviderEnum, PaymentLinkProvider]:
    """Cria os provedores de pagamento configurados.

    Returns:
        Provedores disponíveis por enumeração.
    """
    from app.config import get_settings
    from app.payment_providers import build_payment_providers

    return build_payment_providers(get_settings())


async def build_payment_link_service(
    db: AsyncSession = Depends(get_db),
    providers: dict[PaymentProviderEnum, PaymentLinkProvider] = Depends(get_providers),
) -> PaymentLinkService:
    """Cria o serviço responsável por links de pagamento.

    Args:
        db: Sessão assíncrona fornecida pelo FastAPI.
        providers: Provedores disponíveis por enumeração.

    Returns:
        Instância de PaymentLinkService.
    """
    return PaymentLinkService(db, providers)


async def build_payment_verification_service(
    db: AsyncSession = Depends(get_db),
    providers: dict[PaymentProviderEnum, PaymentLinkProvider] = Depends(get_providers),
) -> PaymentVerificationService:
    """Cria o serviço responsável pela verificação de pagamentos.

    Args:
        db: Sessão assíncrona fornecida pelo FastAPI.
        providers: Provedores disponíveis por enumeração.

    Returns:
        Instância de PaymentVerificationService.
    """
    return PaymentVerificationService(db, providers)


async def build_payment_webhook_service(
    db: AsyncSession = Depends(get_db),
    providers: dict[PaymentProviderEnum, PaymentLinkProvider] = Depends(get_providers),
) -> PaymentWebhookService:
    """Cria o serviço responsável pelos webhooks de pagamento.

    Args:
        db: Sessão assíncrona fornecida pelo FastAPI.
        providers: Provedores disponíveis por enumeração.

    Returns:
        Instância de PaymentWebhookService.
    """
    return PaymentWebhookService(db, providers)
