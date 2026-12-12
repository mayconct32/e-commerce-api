from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.product import Product
from app.repositories.interfaces import ProductRepository as ProductRepositoryProtocol


class ProductRepository(ProductRepositoryProtocol):
    """Implementação SQLAlchemy de persistência de produtos."""

    def __init__(self, db: AsyncSession) -> None:
        """Inicializa o repositório com a sessão do banco.

        Args:
            db: Sessão assíncrona usada nas consultas.
        """
        self.db = db

    async def get_by_id(self, product_id: int) -> Product | None:
        """Busca um produto pelo identificador.

        Args:
            product_id: Identificador do produto.

        Returns:
            Produto encontrado ou ``None``.
        """
        return await self.db.get(Product, product_id)

    async def list(
        self, offset: int = 0, limit: int = 50, only_active: bool = True
    ) -> tuple[list[Product], int]:
        """Lista produtos com paginação e retorna o total.

        Args:
            offset: Quantidade de registros ignorados.
            limit: Quantidade máxima de registros retornados.
            only_active: Indica se apenas produtos ativos devem ser listados.

        Returns:
            Tupla com os produtos encontrados e o total.
        """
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
        """Persiste um novo produto.

        Args:
            product: Entidade que será gravada.

        Returns:
            Produto gravado e recarregado.
        """
        self.db.add(product)
        await self.db.commit()
        await self.db.refresh(product)
        return product

    async def update(self, product: Product) -> Product:
        """Persiste alterações em um produto.

        Args:
            product: Entidade com os campos alterados.

        Returns:
            Produto atualizado e recarregado.
        """
        await self.db.commit()
        await self.db.refresh(product)
        return product
