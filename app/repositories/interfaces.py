from typing import Protocol

from app.models.order import Order
from app.models.payment import Payment
from app.models.product import Product
from app.models.user import User


class UserRepository(Protocol):
    """Operações de persistência para usuários."""

    async def get_by_id(self, user_id: int) -> User | None:
        """Recupera o usuário pelo id, ou None se inexistente."""
        ...

    async def get_by_email(self, email: str) -> User | None:
        """Recupera o usuário pelo e-mail, ou None se inexistente."""
        ...

    async def create(self, user: User) -> User:
        """Persiste um novo usuário e devolve a instância recarregada."""
        ...

    async def update(self, user: User) -> User:
        """Efetiva alterações pendentes e devolve a instância recarregada."""
        ...

    async def list(self, offset: int, limit: int) -> list[User]:
        """Lista paginada de usuários, ordenada por id."""
        ...


class ProductRepository(Protocol):
    """Operações de persistência para produtos."""

    async def get_by_id(self, product_id: int) -> Product | None:
        """Recupera o produto pelo id, ou None se inexistente."""
        ...

    async def list(
        self, offset: int, limit: int, only_active: bool
    ) -> tuple[list[Product], int]:
        """Lista paginada de produtos, com o total para paginação."""
        ...

    async def create(self, product: Product) -> Product:
        """Persiste um novo produto e devolve a instância recarregada."""
        ...

    async def update(self, product: Product) -> Product:
        """Efetiva alterações pendentes e devolve a instância recarregada."""
        ...


class OrderRepository(Protocol):
    """Operações de persistência para pedidos."""

    async def get_by_id(self, order_id: int) -> Order | None:
        """Recupera o pedido pelo id, ou None se inexistente."""
        ...

    async def lock_for_payment(self, order_id: int) -> Order | None:
        """Obtém o bloqueio de escrita usado na criação do pagamento."""
        ...

    async def add(self, order: Order) -> Order:
        """Persiste um novo pedido e devolve a instância recarregada."""
        ...

    async def update(self, order: Order) -> Order:
        """Efetiva alterações pendentes e devolve a instância recarregada."""
        ...

    async def list_by_user(self, user_id: int, offset: int, limit: int) -> list[Order]:
        """Pedidos do usuário, do mais recente para o mais antigo."""
        ...


class PaymentRepository(Protocol):
    """Operações de persistência para pagamentos."""

    async def create(self, payment: Payment) -> Payment:
        """Persiste um novo payment e devolve a instância recarregada."""
        ...

    async def update(self, payment: Payment) -> Payment:
        """Efetiva alterações pendentes e devolve a instância recarregada."""
        ...

    async def get_pending_by_order_and_provider(
        self, order_id: int, provider: str
    ) -> Payment | None:
        """Link ainda pendente do (pedido, provedor), ou None."""
        ...

    async def get_by_order_and_provider(
        self, order_id: int, provider: str
    ) -> Payment | None:
        """Último payment registrado para o (pedido, provedor), ou None."""
        ...

    async def get_by_provider_payment_link_id(self, link_id: str) -> Payment | None:
        """Payment vinculado ao id do link no gateway, ou None."""
        ...


__all__ = [
    "OrderRepository",
    "PaymentRepository",
    "ProductRepository",
    "UserRepository",
]
