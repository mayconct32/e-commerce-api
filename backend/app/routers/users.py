import logging

from fastapi import APIRouter, Depends, Request, status
from fastapi.security import OAuth2PasswordRequestForm

from app.audit import log_audit
from app.dependencies import get_current_user, get_user_service
from app.models.user import User
from app.rate_limit import rate_limit
from app.schemas.users import AuthResponse, UserCreate, UserRead, UserUpdate
from app.services.users import UserService


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/users", tags=["users"])
legacy_auth_router = APIRouter(prefix="/api/v1/auth", tags=["users"])


async def _authenticate(
    form: OAuth2PasswordRequestForm,
    service: UserService,
) -> AuthResponse:
    """Autentica os dados enviados pelo formulário.

    Args:
        form: Formulário com e-mail e senha.
        service: Serviço responsável pela autenticação.

    Returns:
        Token de acesso e seu tipo.
    """
    return {
        "access_token": await service.authenticate(form.username, form.password),
        "token_type": "bearer",
    }


@router.post("", response_model=UserRead, status_code=status.HTTP_201_CREATED)
@rate_limit
async def register_user(
    request: Request,
    payload: UserCreate,
    service: UserService = Depends(get_user_service),
) -> UserRead:
    """Cadastra um usuário com papel comum.

    Args:
        request: Requisição HTTP recebida.
        payload: Dados do novo usuário.
        service: Serviço responsável pelo cadastro.

    Returns:
        Dados públicos do usuário criado.

    Raises:
        ConflictError: Quando o e-mail já está cadastrado.
    """
    return await service.register(payload)


@router.post("/auth/token", response_model=AuthResponse)
@rate_limit
async def login_for_access_token(
    request: Request,
    form: OAuth2PasswordRequestForm = Depends(),
    service: UserService = Depends(get_user_service),
) -> AuthResponse:
    """Autentica o usuário e devolve um token Bearer.

    Args:
        request: Requisição HTTP recebida.
        form: Formulário com e-mail e senha.
        service: Serviço responsável pela autenticação.

    Returns:
        Token de acesso e seu tipo.

    Raises:
        AuthenticationError: Quando as credenciais são inválidas.
    """
    return await _authenticate(form, service)


@legacy_auth_router.post("/token", response_model=AuthResponse, include_in_schema=False)
@rate_limit
async def login_for_access_token_legacy(
    request: Request,
    form: OAuth2PasswordRequestForm = Depends(),
    service: UserService = Depends(get_user_service),
) -> AuthResponse:
    """Mantém o endpoint legado de autenticação.

    Args:
        request: Requisição HTTP recebida.
        form: Formulário com e-mail e senha.
        service: Serviço responsável pela autenticação.

    Returns:
        Token de acesso e seu tipo.

    Raises:
        AuthenticationError: Quando as credenciais são inválidas.
    """
    return await _authenticate(form, service)


@router.get("/me", response_model=UserRead)
@rate_limit
async def read_me(
    request: Request,
    current_user=Depends(get_current_user),
) -> UserRead:
    """Retorna os dados do usuário autenticado.

    Args:
        request: Requisição HTTP recebida.
        current_user: Usuário autenticado.

    Returns:
        Dados públicos do usuário autenticado.
    """
    logger.info("user_profile_read user_id=%s", current_user.id)
    log_audit("user.profile_read", current_user.id)
    return UserRead.model_validate(current_user)


@router.get("/{user_id}", response_model=UserRead)
@rate_limit
async def read_user(
    request: Request,
    user_id: int,
    current_user: User = Depends(get_current_user),
    service: UserService = Depends(get_user_service),
) -> UserRead:
    """Consulta um usuário permitido ao ator atual.

    Args:
        request: Requisição HTTP recebida.
        user_id: Identificador do usuário consultado.
        current_user: Usuário autenticado.
        service: Serviço responsável pela consulta.

    Returns:
        Dados públicos do usuário consultado.

    Raises:
        AccessDeniedError: Quando o ator não pode consultar o usuário.
        NotFoundError: Quando o usuário não existe.
    """
    return await service.get(user_id, current_user)


@router.patch("/{user_id}", response_model=UserRead)
@rate_limit
async def update_user(
    request: Request,
    user_id: int,
    payload: UserUpdate,
    current_user: User = Depends(get_current_user),
    service: UserService = Depends(get_user_service),
) -> UserRead:
    """Atualiza nome ou e-mail de um usuário permitido.

    Args:
        request: Requisição HTTP recebida.
        user_id: Identificador do usuário atualizado.
        payload: Campos que serão alterados.
        current_user: Usuário autenticado.
        service: Serviço responsável pela atualização.

    Returns:
        Dados públicos do usuário atualizado.

    Raises:
        AccessDeniedError: Quando o ator não pode alterar o usuário.
        ConflictError: Quando o novo e-mail já está cadastrado.
        NotFoundError: Quando o usuário não existe.
    """
    return await service.update(user_id, payload, current_user)


@router.get("", response_model=list[UserRead])
@rate_limit
async def list_users(
    request: Request,
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    service: UserService = Depends(get_user_service),
) -> list[UserRead]:
    """Lista usuários como administrador.

    Args:
        request: Requisição HTTP recebida.
        skip: Quantidade de registros ignorados.
        limit: Quantidade máxima de registros retornados.
        current_user: Administrador autenticado.
        service: Serviço responsável pela consulta.

    Returns:
        Lista paginada de usuários.

    Raises:
        AccessDeniedError: Quando o usuário não é administrador.
    """
    service.require_admin(current_user)
    users = await service.list(skip, limit)
    logger.info(
        "user_listed actor_id=%s count=%s",
        current_user.id,
        len(users),
    )
    log_audit(
        "user.listed",
        current_user.id,
        count=len(users),
        offset=skip,
        limit=limit,
    )
    return users


@router.post("/auth/refresh-token", response_model=AuthResponse)
@rate_limit
async def refresh_token(
    request: Request,
    current_user: User = Depends(get_current_user),
    service: UserService = Depends(get_user_service),
) -> AuthResponse:
    """Renova o token do usuário autenticado.

    Args:
        request: Requisição HTTP recebida.
        current_user: Usuário autenticado.
        service: Serviço responsável pela renovação.

    Returns:
        Novo token de acesso e seu tipo.
    """
    return {
        "access_token": service.refresh_token(current_user),
        "token_type": "bearer",
    }