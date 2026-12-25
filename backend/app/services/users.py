import logging

from pydantic import ValidationError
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

_USER_ITEM_KEY = "users:item:{user_id}"
_USER_LIST_KEY = "users:list:{offset}:{limit}"
_USER_LIST_PATTERN = "users:list:*"
_USER_ITEM_TTL = 120
_USER_LIST_TTL = 60


class UserService:
    """Executa regras de negócio relacionadas a usuários e credenciais."""

    def __init__(
        self,
        db: AsyncSession,
        cache: interfaces.CacheRepository,
    ) -> None:
        """Inicializa o serviço com a sessão do banco e o cache.

        Args:
            db: Sessão assíncrona usada pelo repositório.
            cache: Repositório de cache usado nas consultas.
        """
        self.db = db
        self.repository: interfaces.UserRepository = UserRepository(db)
        self.cache = cache

    @staticmethod
    def _item_key(user_id: int) -> str:
        """Monta a chave de cache de um usuário."""
        return _USER_ITEM_KEY.format(user_id=user_id)

    @staticmethod
    def _list_key(offset: int, limit: int) -> str:
        """Monta a chave de cache de uma página de usuários."""
        return _USER_LIST_KEY.format(offset=offset, limit=limit)

    async def _get_cached_user(self, key: str) -> UserRead | None:
        """Recupera um usuário do cache, descartando payloads inválidos."""
        cached = await self.cache.get(key)
        if cached is None:
            return None
        try:
            return UserRead.model_validate(cached)
        except (TypeError, ValueError, ValidationError):
            logger.warning("user_cache_invalid key=%s", key)
            await self.cache.delete(key)
            return None

    async def _get_cached_list(self, key: str) -> list[UserRead] | None:
        """Recupera uma listagem de usuários do cache."""
        cached = await self.cache.get(key)
        if cached is None:
            return None
        try:
            if not isinstance(cached, list):
                raise ValueError("cache payload must be a list")
            return [UserRead.model_validate(item) for item in cached]
        except (TypeError, ValueError, ValidationError):
            logger.warning("user_list_cache_invalid key=%s", key)
            await self.cache.delete(key)
            return None

    async def _invalidate_user(self, user_id: int) -> None:
        """Remove o usuário e as listagens do cache."""
        await self.cache.delete(self._item_key(user_id))
        await self.cache.delete_pattern(_USER_LIST_PATTERN)

    async def register(self, payload: UserCreate) -> UserRead:
        """Cadastra um usuário com papel comum.

        Args:
            payload: Dados informados para o cadastro.

        Returns:
            Dados públicos do usuário criado.

        Raises:
            ConflictError: Quando o e-mail já está cadastrado.
            IntegrityError: Quando o banco rejeita uma inserção que não
                está relacionada ao e-mail duplicado.
        """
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
            # Se duas requisições tentarem cadastrar o mesmo e-mail ao
            # mesmo tempo, uma delas pode receber IntegrityError. O bloco
            # abaixo verifica se o conflito foi causado por esse e-mail.
        except IntegrityError as exc:
            await self.db.rollback()
            if await self.repository.get_by_email(payload.email) is not None:
                raise ConflictError("email already registered") from exc
            raise

        logger.info("user_registered user_id=%s", user.id)
        log_audit("user.registered", user.id, user_id=user.id)
        await self.cache.delete_pattern(_USER_LIST_PATTERN)
        return UserRead.model_validate(user)

    async def authenticate(self, email: str, password: str) -> str:
        """Autentica o usuário e devolve um token JWT.

        Args:
            email: E-mail usado no login.
            password: Senha informada pelo usuário.

        Returns:
            Token JWT criado para o usuário.

        Raises:
            AuthenticationError: Quando o usuário não existe ou a senha
                está incorreta.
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
        """Cria um novo token para o usuário informado.

        Args:
            user: Usuário que terá o token renovado.

        Returns:
            Novo token JWT.
        """
        logger.info("user_token_refreshed user_id=%s", user.id)
        log_audit("user.token_refreshed", user.id)
        return create_access_token(str(user.id))

    async def require_user(self, token: str) -> User:
        """Recupera o usuário associado ao token.

        Args:
            token: Token JWT enviado pelo cliente.

        Returns:
            Usuário autenticado.

        Raises:
            AuthenticationError: Quando o token é inválido ou o usuário
                não existe.
        """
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
        """Verifica se o usuário possui papel ADMIN.

        Args:
            user: Usuário que será verificado.

        Raises:
            AccessDeniedError: Quando o usuário não é administrador.
        """
        if user.role != UserRole.ADMIN:
            logger.warning("user_admin_access_denied user_id=%s", user.id)
            log_audit("user.admin_access_denied", user.id)
            raise AccessDeniedError("admin access required")

    async def get(self, user_id: int, current_user: User) -> UserRead:
        """Consulta um usuário permitido ao ator atual.

        Args:
            user_id: Identificador do usuário consultado.
            current_user: Usuário que faz a consulta.

        Returns:
            Dados públicos do usuário consultado.

        Raises:
            AccessDeniedError: Quando o ator não pode consultar o usuário.
            NotFoundError: Quando o usuário não existe.
        """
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
        key = self._item_key(user_id)
        cached = await self._get_cached_user(key)
        if cached is not None:
            result = cached
        else:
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
            result = UserRead.model_validate(user)
            await self.cache.insert(
                key,
                result.model_dump(mode="json"),
                ttl=_USER_ITEM_TTL,
            )
        logger.info(
            "user_read actor_id=%s target_user_id=%s",
            current_user.id,
            result.id,
        )
        log_audit(
            "user.read",
            current_user.id,
            target_user_id=result.id,
        )
        return result

    async def list(self, offset: int, limit: int) -> list[UserRead]:
        """Lista usuários com paginação.

        Args:
            offset: Quantidade de registros ignorados.
            limit: Quantidade máxima de registros retornados.

        Returns:
            Lista de usuários com dados públicos.
        """
        key = self._list_key(offset, limit)
        cached = await self._get_cached_list(key)
        if cached is not None:
            return cached

        users = await self.repository.list(offset, limit)
        result = [UserRead.model_validate(user) for user in users]
        await self.cache.insert(
            key,
            [user.model_dump(mode="json") for user in result],
            ttl=_USER_LIST_TTL,
        )
        return result

    async def update(self, user_id: int, payload: UserUpdate, current_user: User) -> UserRead:
        """Atualiza nome ou e-mail de um usuário permitido.

        Args:
            user_id: Identificador do usuário atualizado.
            payload: Campos que devem ser alterados.
            current_user: Usuário que solicita a atualização.

        Returns:
            Dados públicos do usuário atualizado.

        Raises:
            AccessDeniedError: Quando o ator não pode alterar o usuário.
            ConflictError: Quando o novo e-mail já está cadastrado.
            NotFoundError: Quando o usuário não existe.
            IntegrityError: Quando o banco rejeita outra violação de
                integridade.
        """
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
        await self._invalidate_user(user.id)
        return UserRead.model_validate(user)
