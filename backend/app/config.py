from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


PROJECT_ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Configurações tipadas da aplicação."""

    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        env_ignore_empty=True,
        case_sensitive=False,
        extra="ignore",
    )

    app_env: Literal["dev", "prod"]
    base_url: str
    database_url: str
    secret_key: str
    access_token_expire_minutes: float
    origins: list[str]

    stripe_api_key: str | None = None
    stripe_webhook_secret: str | None = None

    redis_host: str 
    redis_port: int 
    redis_db: int 
    redis_max_connections: int 
    redis_connect_timeout: float 
    redis_socket_timeout: float 


@lru_cache
def get_settings() -> Settings:
    """Carrega as configurações da aplicação.

    Returns:
        Instância única das configurações carregadas.
    """
    return Settings()
