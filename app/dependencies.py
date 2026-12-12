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
    """Constrói o UserService com a sessão do request."""
    return UserService(db)


async def get_product_service(db: AsyncSession = Depends(get_db)) -> ProductService:
    """Constrói o ProductService com a sessão do request."""
    return ProductService(db)


async def get_order_service(db: AsyncSession = Depends(get_db)) -> OrderService:
    """Constrói o OrderService com a sessão do request."""
    return OrderService(db)


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Usuário autenticado a partir do token Bearer do request."""
    return await UserService(db).require_user(token)


async def get_current_admin(current_user: User = Depends(get_current_user)) -> User:
    """Exige papel ADMIN; recusa usuários comuns nas rotas administrativas."""
    if current_user.role != UserRole.ADMIN:
        logger.warning("admin_access_denied user_id=%s", current_user.id)
        log_audit("admin.access_denied", current_user.id)
        raise AccessDeniedError("admin access required")
    return current_user


def get_providers() -> dict[PaymentProviderEnum, PaymentLinkProvider]:
    """Provedores de pagamento com credenciais configuradas.

    Função isolada para ser sobrescrita nos testes com fakes, sem tocar
    em código de produção ou chamar APIs reais dos gateways.
    """
    from app.config import get_settings
    from app.payment_providers import build_payment_providers

    return build_payment_providers(get_settings())


async def build_payment_link_service(
    db: AsyncSession = Depends(get_db),
    providers: dict[PaymentProviderEnum, PaymentLinkProvider] = Depends(get_providers),
) -> PaymentLinkService:
    """Constrói o serviço responsável por links de pagamento."""
    return PaymentLinkService(db, providers)


async def build_payment_verification_service(
    db: AsyncSession = Depends(get_db),
    providers: dict[PaymentProviderEnum, PaymentLinkProvider] = Depends(get_providers),
) -> PaymentVerificationService:
    """Constrói o serviço responsável pela verificação de pagamentos."""
    return PaymentVerificationService(db, providers)


async def build_payment_webhook_service(
    db: AsyncSession = Depends(get_db),
    providers: dict[PaymentProviderEnum, PaymentLinkProvider] = Depends(get_providers),
) -> PaymentWebhookService:
    """Constrói o serviço responsável pelos webhooks de pagamento."""
    return PaymentWebhookService(db, providers)
