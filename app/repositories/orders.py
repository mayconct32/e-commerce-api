from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.order import Order
from app.repositories.interfaces import OrderRepository as OrderRepositoryProtocol


class OrderRepository(OrderRepositoryProtocol):
    """Implementação SQLAlchemy de persistência de pedidos."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_by_id(self, order_id: int) -> Order | None:
        """Recupera o pedido pelo id, ou None se inexistente."""
        # selectin já carrega itens e evita N+1 ao serializar o pedido.
        statement = select(Order).where(Order.id == order_id)
        return (await self.db.scalars(statement)).first()

    async def add(self, order: Order) -> Order:
        """Persiste um novo pedido e devolve a instância recarregada."""
        self.db.add(order)
        await self.db.commit()
        await self.db.refresh(order)
        return order

    async def update(self, order: Order) -> Order:
        """Efetiva alterações pendentes e devolve a instância recarregada."""
        await self.db.commit()
        await self.db.refresh(order)
        return order

    async def list_by_user(self, user_id: int, offset: int = 0, limit: int = 50) -> list[Order]:
        """Pedidos do usuário, do mais recente para o mais antigo."""
        statement = (
            select(Order)
            .where(Order.user_id == user_id)
            .order_by(Order.id.desc())
            .offset(offset)
            .limit(limit)
        )
        return list((await self.db.scalars(statement)).all())
