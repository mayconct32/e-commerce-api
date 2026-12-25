from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Self

from redis.asyncio import Redis
from redis.asyncio.retry import Retry
from redis.backoff import NoBackoff

from app.config import Settings, get_settings


class RedisConnection:
    """Encapsula o cliente assíncrono de conexão com o Redis."""

    def __init__(self, settings: Settings | None = None) -> None:
        """Inicializa o cliente com a configuração tipada.

        Args:
            settings: Configurações da aplicação. Quando omitido, utiliza
                as configurações carregadas do ambiente.
        """
        current_settings = settings or get_settings()
        self._client = Redis(
            host=current_settings.redis_host,
            port=current_settings.redis_port,
            db=current_settings.redis_db,
            decode_responses=True,
            max_connections=current_settings.redis_max_connections,
            socket_connect_timeout=current_settings.redis_connect_timeout,
            socket_timeout=current_settings.redis_socket_timeout,
            retry=Retry(NoBackoff(), 0)
        )

    async def get(self, key: str) -> str | None:
        """Busca um valor pelo identificador.

        Args:
            key: Chave a ser consultada.

        Returns:
            Valor armazenado ou ``None`` quando a chave não existe.
        """
        return await self._client.get(key)

    async def set(self, key: str, value: str, ttl: int | None = None) -> None:
        """Armazena um valor, opcionalmente com tempo de expiração.

        Args:
            key: Chave a ser gravada.
            value: Valor serializado.
            ttl: Tempo de expiração em segundos.

        Raises:
            ValueError: Quando ``ttl`` não é maior que zero.
        """
        if ttl is not None and ttl <= 0:
            raise ValueError("ttl must be greater than zero")
        await self._client.set(key, value, ex=ttl)

    async def delete(self, *keys: str) -> int:
        """Remove chaves exatas.

        Args:
            *keys: Chaves a serem removidas.

        Returns:
            Quantidade de chaves removidas.
        """
        if not keys:
            return 0
        return int(await self._client.delete(*keys))

    async def delete_pattern(self, pattern: str, batch_size: int = 100) -> int:
        """Remove chaves que correspondem a um padrão.

        Args:
            pattern: Padrão glob aceito pelo comando SCAN.
            batch_size: Quantidade de chaves processadas por lote.

        Returns:
            Quantidade de chaves removidas.

        Raises:
            ValueError: Quando ``batch_size`` não é maior que zero.
        """
        if batch_size <= 0:
            raise ValueError("batch_size must be greater than zero")

        deleted = 0
        batch: list[str] = []
        keys: AsyncIterator[str] = self._client.scan_iter(
            match=pattern,
            count=batch_size,
        )
        async for key in keys:
            batch.append(key)
            if len(batch) >= batch_size:
                deleted += int(await self._client.unlink(*batch))
                batch.clear()
        if batch:
            deleted += int(await self._client.unlink(*batch))
        return deleted

    async def close(self) -> None:
        """Fecha o pool de conexões do cliente Redis."""
        await self._client.aclose()

    async def __aenter__(self) -> Self:
        """Retorna a conexão para uso em contexto assíncrono."""
        return self

    async def __aexit__(
        self,
        exc_type: object,
        exc_value: object,
        traceback: object,
    ) -> None:
        """Fecha a conexão ao sair do contexto assíncrono."""
        await self.close()


@asynccontextmanager
async def redis_lifespan() -> AsyncIterator[RedisConnection]:
    """Inicializa e finaliza a conexão Redis.

    Yields:
        Conexão Redis disponível durante o ciclo de vida da aplicação.
    """
    async with RedisConnection() as redis:
        yield redis
