"""Utilitários de hash de senha e geração/verificação de tokens JWT."""

from datetime import UTC, datetime, timedelta

import bcrypt
import jwt

from app.config import get_settings


def hash_password(plain: str) -> str:
    """Gera um hash bcrypt da senha."""
    return bcrypt.hashpw(plain.encode(), bcrypt.gensalt()).decode()


def verify_password(plain: str, hashed: str) -> bool:
    """Verifica uma senha contra seu hash."""
    try:
        return bcrypt.checkpw(plain.encode(), hashed.encode())
    except ValueError:
        return False


def create_access_token(subject: str) -> str:
    """Cria um JWT com o id do usuário no claim `sub`."""
    settings = get_settings()
    expires_delta = timedelta(minutes=settings.access_token_expire_minutes)
    return jwt.encode(
        {
            "sub": subject,
            "exp": datetime.now(UTC) + expires_delta,
        },
        settings.secret_key,
        algorithm="HS256",
    )


def decode_access_token(token: str) -> str | None:
    """Retorna o id do usuário ou `None` para tokens inválidos."""
    try:
        payload = jwt.decode(
            token,
            get_settings().secret_key,
            algorithms=["HS256"],
        )
    except jwt.PyJWTError:
        return None

    sub = payload.get("sub")
    return sub if isinstance(sub, str) else None
