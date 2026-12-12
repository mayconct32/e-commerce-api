from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.enums import PaymentStatus
from app.models.payment import Payment
from app.repositories.interfaces import PaymentRepository as PaymentRepositoryProtocol


class PaymentRepository(PaymentRepositoryProtocol):
    """Implementação SQLAlchemy de persistência de pagamentos."""

    def __init__(self, db: AsyncSession) -> None:
        """Inicializa o repositório com a sessão do banco.

        Args:
            db: Sessão assíncrona usada nas consultas.
        """
        self.db = db

    async def create(self, payment: Payment) -> Payment:
        """Persiste um novo pagamento.

        Args:
            payment: Entidade que será gravada.

        Returns:
            Pagamento gravado e recarregado.
        """
        self.db.add(payment)
        await self.db.commit()
        await self.db.refresh(payment)
        return payment

    async def update(self, payment: Payment) -> Payment:
        """Persiste alterações em um pagamento.

        Args:
            payment: Entidade com os campos alterados.

        Returns:
            Pagamento atualizado e recarregado.
        """
        await self.db.commit()
        await self.db.refresh(payment)
        return payment

    async def get_pending_by_order_and_provider(
        self, order_id: int, provider: str
    ) -> Payment | None:
        """Busca o link pendente de um pedido e provedor.

        Args:
            order_id: Identificador do pedido.
            provider: Nome do provedor.

        Returns:
            Pagamento pendente ou ``None``.
        """
        statement = (
            select(Payment)
            .where(
                Payment.order_id == order_id,
                Payment.provider == provider,
                Payment.status == PaymentStatus.PENDING.value,
            )
            .order_by(Payment.id.desc())
        )
        return (await self.db.scalars(statement)).first()

    async def get_pending_by_order(self, order_id: int) -> Payment | None:
        """Busca o link pendente do pedido, independentemente do provedor.

        Args:
            order_id: Identificador do pedido.

        Returns:
            Pagamento pendente ou ``None``.
        """
        statement = (
            select(Payment)
            .where(
                Payment.order_id == order_id,
                Payment.status == PaymentStatus.PENDING.value,
            )
            .order_by(Payment.id.desc())
        )
        return (await self.db.scalars(statement)).first()

    async def get_by_order_and_provider(
        self, order_id: int, provider: str
    ) -> Payment | None:
        """Busca o último pagamento de um pedido e provedor.

        Args:
            order_id: Identificador do pedido.
            provider: Nome do provedor.

        Returns:
            Último pagamento encontrado ou ``None``.
        """
        statement = (
            select(Payment)
            .where(
                Payment.order_id == order_id,
                Payment.provider == provider,
            )
            .order_by(Payment.id.desc())
        )
        return (await self.db.scalars(statement)).first()

    async def get_by_provider_payment_link_id(self, link_id: str) -> Payment | None:
        """Busca um pagamento pelo identificador do link.

        Args:
            link_id: Identificador do link no gateway.

        Returns:
            Pagamento encontrado ou ``None``.
        """
        statement = select(Payment).where(
            Payment.provider_payment_link_id == link_id
        )
        return (await self.db.scalars(statement)).first()
