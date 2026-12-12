from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.order import Order
from app.repositories.interfaces import OrderRepository as OrderRepositoryProtocol


class OrderRepository(OrderRepositoryProtocol):
    """Implementação SQLAlchemy de persistência de pedidos."""

    def __init__(self, db: AsyncSession) -> None:
        """Inicializa o repositório com a sessão do banco.

        Args:
            db: Sessão assíncrona usada nas consultas.
        """
        self.db = db

    async def get_by_id(self, order_id: int) -> Order | None:
        """Busca um pedido pelo identificador.

        Args:
            order_id: Identificador do pedido.

        Returns:
            Pedido encontrado ou ``None``.
        """
        # selectin já carrega itens e evita N+1 ao serializar o pedido.
        statement = select(Order).where(Order.id == order_id)
        return (await self.db.scalars(statement)).first()

    async def lock_for_payment(self, order_id: int) -> Order | None:
        """Obtém o bloqueio usado durante a criação do pagamento.

        Args:
            order_id: Identificador do pedido.

        Returns:
            Pedido bloqueado ou ``None``.
        """
        await self.db.execute(
            update(Order)
            .where(Order.id == order_id)
            .values(status=Order.status)
            .execution_options(synchronize_session=False)
        )
        statement = (
            select(Order)
            .where(Order.id == order_id)
            .execution_options(populate_existing=True)
        )
        return (await self.db.scalars(statement)).first()

    async def add(self, order: Order) -> Order:
        """Persiste um novo pedido.

        Args:
            order: Entidade que será gravada.

        Returns:
            Pedido gravado e recarregado.
        """
        self.db.add(order)
        await self.db.commit()
        await self.db.refresh(order)
        return order

    async def update(self, order: Order) -> Order:
        """Persiste alterações em um pedido.

        Args:
            order: Entidade com os campos alterados.

        Returns:
            Pedido atualizado e recarregado.
        """
        await self.db.commit()
        await self.db.refresh(order)
        return order

    async def list_by_user(self, user_id: int, offset: int = 0, limit: int = 50) -> list[Order]:
        """Lista os pedidos de um usuário.

        Args:
            user_id: Identificador do usuário.
            offset: Quantidade de registros ignorados.
            limit: Quantidade máxima de registros retornados.

        Returns:
            Pedidos ordenados do mais recente para o mais antigo.
        """
        statement = (
            select(Order)
            .where(Order.user_id == user_id)
            .order_by(Order.id.desc())
            .offset(offset)
            .limit(limit)
        )
        return list((await self.db.scalars(statement)).all())
