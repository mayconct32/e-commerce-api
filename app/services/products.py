import logging

from pydantic import ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit import log_audit
from app.exceptions import NotFoundError
from app.models.product import Product
from app.repositories import interfaces
from app.repositories.products import ProductRepository
from app.schemas.products import (
    ProductCreate,
    ProductRead,
    ProductUpdate,
    brl_to_cents,
    cents_to_brl,
)


logger = logging.getLogger(__name__)

_PRODUCT_ITEM_KEY = "products:item:{product_id}"
_PRODUCT_LIST_KEY = "products:list:{offset}:{limit}"
_PRODUCT_LIST_PATTERN = "products:list:*"
_PRODUCT_ITEM_TTL = 300
_PRODUCT_LIST_TTL = 60


class ProductService:
    """Gerencia o cadastro, consulta e atualização de produtos."""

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
        self.repository: interfaces.ProductRepository = ProductRepository(db)
        self.cache = cache

    @staticmethod
    def _item_key(product_id: int) -> str:
        """Monta a chave de cache de um produto.

        Args:
            product_id: Identificador do produto.

        Returns:
            Chave de cache do produto.
        """
        return _PRODUCT_ITEM_KEY.format(product_id=product_id)

    @staticmethod
    def _list_key(offset: int, limit: int) -> str:
        """Monta a chave de cache de uma página de produtos.

        Args:
            offset: Quantidade de registros ignorados.
            limit: Quantidade máxima de registros retornados.

        Returns:
            Chave de cache da listagem.
        """
        return _PRODUCT_LIST_KEY.format(offset=offset, limit=limit)

    async def _get_cached_product(self, key: str) -> ProductRead | None:
        """Recupera um produto do cache, descartando payloads inválidos.

        Args:
            key: Chave do produto no cache.

        Returns:
            Produto cacheado ou ``None`` quando ausente ou inválido.
        """
        cached = await self.cache.get(key)
        if cached is None:
            return None
        try:
            return ProductRead.model_validate(cached)
        except (TypeError, ValueError, ValidationError):
            logger.warning("product_cache_invalid key=%s", key)
            await self.cache.delete(key)
            return None

    async def _get_cached_list(
        self,
        key: str,
    ) -> tuple[list[ProductRead], int] | None:
        """Recupera uma listagem de produtos do cache.

        Args:
            key: Chave da listagem no cache.

        Returns:
            Lista e total cacheados, ou ``None`` quando ausente ou inválido.
        """
        cached = await self.cache.get(key)
        if cached is None:
            return None
        try:
            if not isinstance(cached, dict):
                raise ValueError("cache payload must be a dict")
            items = cached.get("items")
            total = cached.get("total")
            if not isinstance(items, list) or not isinstance(total, int):
                raise ValueError("invalid cache payload shape")
            return [ProductRead.model_validate(item) for item in items], total
        except (TypeError, ValueError, ValidationError):
            logger.warning("product_list_cache_invalid key=%s", key)
            await self.cache.delete(key)
            return None

    async def _invalidate_product(self, product_id: int) -> None:
        """Remove o produto e as listagens do cache.

        Args:
            product_id: Identificador do produto alterado.
        """
        await self.cache.delete(self._item_key(product_id))
        await self.cache.delete_pattern(_PRODUCT_LIST_PATTERN)

    def _to_read(self, product: Product) -> ProductRead:
        """Converte um produto em seu schema de resposta.

        Args:
            product: Entidade do produto.

        Returns:
            Dados do produto preparados para a API.
        """
        data = {
            "id": product.id,
            "name": product.name,
            "description": product.description,
            "price": cents_to_brl(int(product.price_cents)),
            "is_active": product.is_active,
            "created_at": product.created_at,
        }
        return ProductRead.model_validate(data)

    async def create(self, payload: ProductCreate, actor_id: int) -> ProductRead:
        """Cadastra um produto ativo.

        Args:
            payload: Dados do produto.
            actor_id: Identificador do usuário que criou o produto.

        Returns:
            Dados do produto criado.
        """
        product = await self.repository.create(
            Product(
                name=payload.name,
                description=payload.description,
                price_cents=brl_to_cents(payload.price),
                is_active=True,
            )
        )
        logger.info("product_created product_id=%s", product.id)
        log_audit("product.created", actor_id, product_id=product.id)
        await self.cache.delete_pattern(_PRODUCT_LIST_PATTERN)
        return self._to_read(product)

    async def get(self, product_id: int) -> ProductRead:
        """Consulta um produto pelo identificador.

        Args:
            product_id: Identificador do produto.

        Returns:
            Dados do produto encontrado.

        Raises:
            NotFoundError: Quando o produto não existe.
        """
        key = self._item_key(product_id)
        cached = await self._get_cached_product(key)
        if cached is not None:
            return cached

        product = await self.repository.get_by_id(product_id)
        if product is None:
            raise NotFoundError("product not found")
        result = self._to_read(product)
        await self.cache.insert(
            key,
            result.model_dump(mode="json"),
            ttl=_PRODUCT_ITEM_TTL,
        )
        return result

    async def list(self, offset: int, limit: int) -> tuple[list[ProductRead], int]:
        """Lista produtos ativos com paginação.

        Args:
            offset: Quantidade de registros ignorados.
            limit: Quantidade máxima de registros retornados.

        Returns:
            Tupla com a lista de produtos e o total encontrado.
        """
        key = self._list_key(offset, limit)
        cached = await self._get_cached_list(key)
        if cached is not None:
            return cached

        products, total = await self.repository.list(offset, limit)
        result = [self._to_read(p) for p in products]
        await self.cache.insert(
            key,
            {
                "items": [product.model_dump(mode="json") for product in result],
                "total": total,
            },
            ttl=_PRODUCT_LIST_TTL,
        )
        return result, total

    async def update(
        self, product_id: int, payload: ProductUpdate, actor_id: int
    ) -> ProductRead:
        """Atualiza parcialmente um produto existente.

        Args:
            product_id: Identificador do produto.
            payload: Campos que devem ser alterados.
            actor_id: Identificador do usuário que fez a alteração.

        Returns:
            Dados do produto atualizado.

        Raises:
            NotFoundError: Quando o produto não existe.
        """
        product = await self.repository.get_by_id(product_id)
        if product is None:
            raise NotFoundError("product not found")
        if payload.name is not None:
            product.name = payload.name
        if payload.description is not None:
            product.description = payload.description
        if payload.price is not None:
            product.price_cents = brl_to_cents(payload.price)
        if payload.is_active is not None:
            product.is_active = payload.is_active
        await self.repository.update(product)
        logger.info("product_updated product_id=%s", product.id)
        log_audit("product.updated", actor_id, product_id=product.id)
        await self._invalidate_product(product_id)
        return self._to_read(product)

    async def deactivate(self, product_id: int, actor_id: int) -> ProductRead:
        """Desativa um produto sem removê-lo do banco.

        Args:
            product_id: Identificador do produto.
            actor_id: Identificador do usuário que fez a alteração.

        Returns:
            Dados do produto desativado.

        Raises:
            NotFoundError: Quando o produto não existe.
        """
        product = await self.repository.get_by_id(product_id)
        if product is None:
            raise NotFoundError("product not found")
        product.is_active = False
        await self.repository.update(product)
        logger.info("product_deactivated product_id=%s", product.id)
        log_audit("product.deactivated", actor_id, product_id=product.id)
        await self._invalidate_product(product_id)
        return self._to_read(product)
