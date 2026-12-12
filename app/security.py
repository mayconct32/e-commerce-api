from datetime import UTC, datetime, timedelta

import bcrypt
import jwt

from app.config import get_settings


def hash_password(plain: str) -> str:
    """Gera o hash bcrypt de uma senha.

    Args:
        plain: Senha em texto puro.

    Returns:
        Hash bcrypt codificado em texto.
    """
    return bcrypt.hashpw(plain.encode(), bcrypt.gensalt()).decode()


def verify_password(plain: str, hashed: str) -> bool:
    """Compara uma senha com seu hash bcrypt.

    Args:
        plain: Senha em texto puro.
        hashed: Hash bcrypt armazenado.

    Returns:
        ``True`` quando a senha corresponde ao hash.
    """
    try:
        return bcrypt.checkpw(plain.encode(), hashed.encode())
    except ValueError:
        return False


def create_access_token(subject: str) -> str:
    """Cria um token JWT para o usuário.

    Args:
        subject: Identificador do usuário colocado no claim ``sub``.

    Returns:
        Token JWT codificado.
    """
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
    """Recupera o identificador do usuário em um token.

    Args:
        token: Token JWT recebido.

    Returns:
        Identificador do usuário ou ``None`` quando o token é inválido.
    """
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
