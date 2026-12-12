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
    """Cadastro público de usuário com papel comum (USER)."""
    return await service.register(payload)


@router.post("/auth/token", response_model=AuthResponse)
@rate_limit
async def login_for_access_token(
    request: Request,
    form: OAuth2PasswordRequestForm = Depends(),
    service: UserService = Depends(get_user_service),
) -> AuthResponse:
    """Login por e-mail (campo username) e senha; devolve JWT Bearer."""
    return await _authenticate(form, service)


@legacy_auth_router.post("/token", response_model=AuthResponse, include_in_schema=False)
@rate_limit
async def login_for_access_token_legacy(
    request: Request,
    form: OAuth2PasswordRequestForm = Depends(),
    service: UserService = Depends(get_user_service),
) -> AuthResponse:
    return await _authenticate(form, service)


@router.get("/me", response_model=UserRead)
@rate_limit
async def read_me(
    request: Request,
    current_user=Depends(get_current_user),
) -> UserRead:
    """Dados do usuário autenticado."""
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
    """Consulta de usuário; dono ou ADMIN."""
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
    """Atualização de dados básicos (nome/email); dono ou ADMIN."""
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
    """Listagem de usuários (ADMIN); paginação skip/limit."""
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
    return {
        "access_token": service.refresh_token(current_user),
        "token_type": "bearer",
    }