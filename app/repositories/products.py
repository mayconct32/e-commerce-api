from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.product import Product
from app.repositories.interfaces import ProductRepository as ProductRepositoryProtocol


class ProductRepository(ProductRepositoryProtocol):
    """Implementação SQLAlchemy de persistência de produtos."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_by_id(self, product_id: int) -> Product | None:
        """Recupera o produto pelo id, ou None se inexistente."""
        return await self.db.get(Product, product_id)

    async def list(
        self, offset: int = 0, limit: int = 50, only_active: bool = True
    ) -> tuple[list[Product], int]:
        """Lista paginada de produtos com o total (para headers de paginação)."""
        statement = select(Product)
        if only_active:
            statement = statement.where(Product.is_active)
        total = await self.db.scalar(
            select(func.count()).select_from(statement.subquery())
        )
        rows = await self.db.scalars(
            statement.order_by(Product.id).offset(offset).limit(limit)
        )
        return list(rows.all()), int(total or 0)

    async def create(self, product: Product) -> Product:
        """Persiste um novo produto e devolve a instância recarregada."""
        self.db.add(product)
        await self.db.commit()
        await self.db.refresh(product)
        return product

    async def update(self, product: Product) -> Product:
        """Efetiva alterações pendentes e devolve a instância recarregada."""
        await self.db.commit()
        await self.db.refresh(product)
        return product
