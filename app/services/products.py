import logging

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


class ProductService:
    """CRUD de produtos; valores monetários sempre normalizados em centavos."""

    def __init__(self, db: AsyncSession) -> None:
        self.repository: interfaces.ProductRepository = ProductRepository(db)

    def _to_read(self, product: Product) -> ProductRead:
        """Converte a entidade Product no schema de leitura da API."""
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
        """Cadastra um produto ativo com preço convertido para centavos."""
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
        return self._to_read(product)

    async def get(self, product_id: int) -> ProductRead:
        """Consulta um produto ativo pelo id."""
        product = await self.repository.get_by_id(product_id)
        if product is None:
            raise NotFoundError("product not found")
        return self._to_read(product)

    async def list(self, offset: int, limit: int) -> tuple[list[ProductRead], int]:
        """Lista paginada de produtos ativos, com o total."""
        products, total = await self.repository.list(offset, limit)
        return [self._to_read(p) for p in products], total

    async def update(
        self, product_id: int, payload: ProductUpdate, actor_id: int
    ) -> ProductRead:
        """Atualiza parcialmente um produto existente."""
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
        return self._to_read(product)

    async def deactivate(self, product_id: int, actor_id: int) -> ProductRead:
        """Exclusão lógica: mantém histórico de pedidos consistente."""
        product = await self.repository.get_by_id(product_id)
        if product is None:
            raise NotFoundError("product not found")
        product.is_active = False
        await self.repository.update(product)
        logger.info("product_deactivated product_id=%s", product.id)
        log_audit("product.deactivated", actor_id, product_id=product.id)
        return self._to_read(product)
