from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from sqlalchemy.engine import URL, make_url
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import get_settings


_settings = get_settings()

_ASYNC_DRIVERS = {
    "sqlite": "sqlite+aiosqlite",
    "sqlite+pysqlite": "sqlite+aiosqlite",
    "postgresql": "postgresql+asyncpg",
    "postgresql+psycopg": "postgresql+asyncpg",
    "postgresql+psycopg2": "postgresql+asyncpg",
    "postgresql+pg8000": "postgresql+asyncpg",
    "mysql": "mysql+aiomysql",
    "mysql+pymysql": "mysql+aiomysql",
    "mysql+mysqldb": "mysql+aiomysql",
}
_SUPPORTED_ASYNC_DRIVERS = {
    "sqlite+aiosqlite",
    "postgresql+asyncpg",
    "mysql+aiomysql",
}


def _async_database_url(database_url: str) -> URL:
    """Converte a URL para um driver assíncrono suportado.

    Args:
        database_url: URL configurada para o banco.

    Returns:
        URL com o driver assíncrono correspondente.

    Raises:
        ValueError: Quando o driver informado não é suportado.
    """
    url = make_url(database_url)
    if url.drivername in _ASYNC_DRIVERS:
        return url.set(drivername=_ASYNC_DRIVERS[url.drivername])
    if url.drivername not in _SUPPORTED_ASYNC_DRIVERS:
        supported = ", ".join(sorted(_SUPPORTED_ASYNC_DRIVERS))
        raise ValueError(f"DATABASE_URL must use an async driver ({supported})")
    return url


engine = create_async_engine(_async_database_url(_settings.database_url), pool_pre_ping=True)

SessionLocal = async_sessionmaker(
    bind=engine,
    autoflush=False,
    expire_on_commit=False,
)


async def get_db() -> AsyncIterator[AsyncSession]:
    """Fornece uma sessão do banco para uma requisição.

    Yields:
        Sessão assíncrona aberta durante o processamento.
    """
    async with SessionLocal() as db:
        yield db


@asynccontextmanager
async def database_lifespan() -> AsyncIterator[None]:
    """Inicializa e finaliza os recursos do banco.

    Yields:
        Controle durante o ciclo de vida da aplicação.
    """
    from app.models import Base

    try:
        async with engine.begin() as connection:
            await connection.run_sync(Base.metadata.create_all)
        yield
    finally:
        await engine.dispose()
