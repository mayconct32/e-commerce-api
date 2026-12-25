import json
import logging
from typing import Any

from redis.exceptions import RedisError

from app.cache import RedisConnection
from app.repositories.interfaces import CacheRepository as CacheRepositoryProtocol


logger = logging.getLogger(__name__)


class RedisRepository(CacheRepositoryProtocol):
    """Implementa operações de cache usando o Redis.

    Falhas de comunicação com o Redis são registradas e tratadas como
    indisponibilidade do cache, sem interromper o fluxo principal.
    """

    def __init__(self, redis_conn: RedisConnection) -> None:
        """Inicializa o repositório com a conexão Redis.

        Args:
            redis_conn: Conexão assíncrona usada nas operações.
        """
        self.redis_conn = redis_conn

    async def insert(
        self,
        key: str,
        value: Any,
        ttl: int | None = None,
    ) -> None:
        """Armazena um valor serializado em JSON.

        Args:
            key: Chave do item no cache.
            value: Valor a ser serializado.
            ttl: Tempo de expiração em segundos.

        Raises:
            ValueError: Quando ``ttl`` não é maior que zero.
        """
        serialized = json.dumps(value, default=str)
        try:
            await self.redis_conn.set(key, serialized, ttl=ttl)
        except RedisError:
            logger.warning("cache_write_failed key=%s", key, exc_info=True)

    async def get(self, key: str) -> Any | None:
        """Recupera um valor do cache.

        Args:
            key: Chave do item no cache.

        Returns:
            Valor desserializado, texto original quando não é JSON válido
            ou ``None`` quando a chave não existe.
        """
        try:
            response = await self.redis_conn.get(key)
        except RedisError:
            logger.warning("cache_read_failed key=%s", key, exc_info=True)
            return None
        if response is None:
            return None
        try:
            return json.loads(response)
        except json.JSONDecodeError:
            return response

    async def delete(self, *keys: str) -> int:
        """Remove chaves exatas do cache.

        Args:
            *keys: Chaves a serem removidas.

        Returns:
            Quantidade de chaves removidas.
        """
        try:
            return await self.redis_conn.delete(*keys)
        except RedisError:
            logger.warning("cache_delete_failed keys=%s", keys, exc_info=True)
            return 0

    async def delete_pattern(self, pattern: str, batch_size: int = 100) -> int:
        """Remove chaves do cache que correspondem a um padrão.

        Args:
            pattern: Padrão glob usado na varredura.
            batch_size: Quantidade de chaves removidas por lote.

        Returns:
            Quantidade de chaves removidas.
        """
        try:
            return await self.redis_conn.delete_pattern(pattern, batch_size=batch_size)
        except RedisError:
            logger.warning(
                "cache_delete_pattern_failed pattern=%s",
                pattern,
                exc_info=True,
            )
            return 0
