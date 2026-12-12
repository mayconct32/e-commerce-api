import logging

from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from app.audit import log_audit
from app.exceptions import (
    AccessDeniedError,
    AuthenticationError,
    ConflictError,
    NotFoundError,
)
from app.models.user import User, UserRole
from app.repositories import interfaces
from app.repositories.users import UserRepository
from app.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from app.schemas.users import UserCreate, UserRead, UserUpdate


logger = logging.getLogger(__name__)


class UserService:
    """Regras de negócio de usuários e credenciais."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.repository: interfaces.UserRepository = UserRepository(db)

    async def register(self, payload: UserCreate) -> UserRead:
        """Cadastra usuário com papel comum; recusa e-mail já registrado."""
        if await self.repository.get_by_email(payload.email):
            raise ConflictError("email already registered")
        await self.db.commit()
        try:
            user = await self.repository.create(
                User(
                    full_name=payload.full_name,
                    email=payload.email,
                    hashed_password=await run_in_threadpool(
                        hash_password, payload.password
                    ),
                )
            )
            # O e-mail está configurado como único por padrão(UNIQUE)
            # no banco de dados. Caso ocorram duas requisições ao
            # mesmo tempo com as mesmas credenciais, pode ser lançado o
            # erro "IntegrityError" por conta do assincronismo no fluxo
            # de execução. O bloco except verificará se esse erro está
            # realmente relacionado à duplicidade do e-mail no banco de
            # dados e retornará "ConflictError" se a condiçao for verdadeira.
        except IntegrityError as exc:
            await self.db.rollback()
            if await self.repository.get_by_email(payload.email) is not None:
                raise ConflictError("email already registered") from exc
            raise

        logger.info("user_registered user_id=%s", user.id)
        log_audit("user.registered", user.id, user_id=user.id)
        return UserRead.model_validate(user)

    async def authenticate(self, email: str, password: str) -> str:
        """Valida credenciais e devolve um token JWT, se corretas.

        Falha por usuário inexistente ou senha errada tem a mesma
        mensagem e o mesmo erro (evita enumeração de e-mails).
        """
        user = await self.repository.get_by_email(email)
        await self.db.commit()
        generic_error = AuthenticationError("invalid credentials")
        if user is None or not await run_in_threadpool(
            verify_password, password, user.hashed_password
        ):
            logger.warning("user_login_failed")
            log_audit(
                "user.login_failed",
                "anonymous",
                reason="invalid_credentials",
            )
            raise generic_error
        logger.info("user_login_succeeded user_id=%s", user.id)
        log_audit("user.login_succeeded", user.id)
        return create_access_token(str(user.id))

    def refresh_token(self, user: User) -> str:
        logger.info("user_token_refreshed user_id=%s", user.id)
        log_audit("user.token_refreshed", user.id)
        return create_access_token(str(user.id))

    async def require_user(self, token: str) -> User:
        """Resolve o token para um usuário autenticado, ou autentica falha."""
        user_id = decode_access_token(token)
        if user_id is None:
            logger.warning("user_token_rejected")
            log_audit(
                "user.token_rejected",
                "anonymous",
                reason="invalid_or_expired",
            )
            raise AuthenticationError("invalid or expired token")
        user = await self.repository.get_by_id(int(user_id))
        if user is None:
            # Token válido mas usuário removido: sessão inválida.
            logger.warning("user_token_rejected")
            log_audit(
                "user.token_rejected",
                "anonymous",
                reason="invalid_or_expired",
            )
            raise AuthenticationError("invalid or expired token")
        return user

    def require_admin(self, user: User) -> None:
        """Garante papel ADMIN, recusando usuários comuns."""
        if user.role != UserRole.ADMIN:
            logger.warning("user_admin_access_denied user_id=%s", user.id)
            log_audit("user.admin_access_denied", user.id)
            raise AccessDeniedError("admin access required")

    async def get(self, user_id: int, current_user: User) -> UserRead:
        """Consulta de usuário; o próprio usuário e ADMIN podem ver."""
        if user_id != current_user.id and current_user.role != UserRole.ADMIN:
            logger.warning(
                "user_read_denied actor_id=%s target_user_id=%s",
                current_user.id,
                user_id,
            )
            log_audit(
                "user.read_denied",
                current_user.id,
                target_user_id=user_id,
            )
            raise AccessDeniedError("access denied")
        user = await self.repository.get_by_id(user_id)
        if user is None:
            logger.warning(
                "user_read_not_found actor_id=%s target_user_id=%s",
                current_user.id,
                user_id,
            )
            log_audit(
                "user.read_not_found",
                current_user.id,
                target_user_id=user_id,
            )
            raise NotFoundError("user not found")
        logger.info(
            "user_read actor_id=%s target_user_id=%s",
            current_user.id,
            user.id,
        )
        log_audit(
            "user.read",
            current_user.id,
            target_user_id=user.id,
        )
        return UserRead.model_validate(user)

    async def list(self, offset: int, limit: int) -> list[UserRead]:
        """Lista paginada de usuários (uso restrito a ADMIN)."""
        users = await self.repository.list(offset, limit)
        return [UserRead.model_validate(user) for user in users]

    async def update(self, user_id: int, payload: UserUpdate, current_user: User) -> UserRead:
        """Atualiza dados básicos do próprio usuário (ou qualquer um, ADMIN)."""
        if user_id != current_user.id and current_user.role != UserRole.ADMIN:
            logger.warning(
                "user_update_denied actor_id=%s target_user_id=%s",
                current_user.id,
                user_id,
            )
            log_audit(
                "user.update_denied",
                current_user.id,
                target_user_id=user_id,
            )
            raise AccessDeniedError("access denied")
        user = await self.repository.get_by_id(user_id)
        if user is None:
            logger.warning(
                "user_update_not_found actor_id=%s target_user_id=%s",
                current_user.id,
                user_id,
            )
            log_audit(
                "user.update_not_found",
                current_user.id,
                target_user_id=user_id,
            )
            raise NotFoundError("user not found")
        if payload.full_name is not None:
            user.full_name = payload.full_name
        if payload.email is not None and payload.email != user.email:
            if await self.repository.get_by_email(payload.email):
                raise ConflictError("email already registered")
            user.email = payload.email
        try:
            await self.repository.update(user)
        except IntegrityError as exc:
            await self.db.rollback()
            if (
                payload.email is not None
                and await self.repository.get_by_email(payload.email) is not None
            ):
                raise ConflictError("email already registered") from exc
            raise
        logger.info("user_updated user_id=%s", user.id)
        log_audit(
            "user.updated",
            current_user.id,
            target_user_id=user.id,
        )
        return UserRead.model_validate(user)
