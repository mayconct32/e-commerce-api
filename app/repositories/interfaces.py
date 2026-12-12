from typing import Protocol

from app.models.order import Order
from app.models.payment import Payment
from app.models.product import Product
from app.models.user import User


class UserRepository(Protocol):
    """Operações de persistência para usuários."""

    async def get_by_id(self, user_id: int) -> User | None:
        """Busca um usuário pelo identificador.

        Args:
            user_id: Identificador do usuário.

        Returns:
            Usuário encontrado ou ``None``.
        """
        ...

    async def get_by_email(self, email: str) -> User | None:
        """Busca um usuário pelo e-mail.

        Args:
            email: E-mail usado na consulta.

        Returns:
            Usuário encontrado ou ``None``.
        """
        ...

    async def create(self, user: User) -> User:
        """Persiste um novo usuário.

        Args:
            user: Entidade que será gravada.

        Returns:
            Usuário gravado e recarregado.
        """
        ...

    async def update(self, user: User) -> User:
        """Persiste alterações em um usuário.

        Args:
            user: Entidade com os campos alterados.

        Returns:
            Usuário atualizado e recarregado.
        """
        ...

    async def list(self, offset: int, limit: int) -> list[User]:
        """Lista usuários com paginação.

        Args:
            offset: Quantidade de registros ignorados.
            limit: Quantidade máxima de registros retornados.

        Returns:
            Lista de usuários ordenada por identificador.
        """
        ...


class ProductRepository(Protocol):
    """Operações de persistência para produtos."""

    async def get_by_id(self, product_id: int) -> Product | None:
        """Busca um produto pelo identificador.

        Args:
            product_id: Identificador do produto.

        Returns:
            Produto encontrado ou ``None``.
        """
        ...

    async def list(
        self, offset: int, limit: int, only_active: bool
    ) -> tuple[list[Product], int]:
        """Lista produtos com paginação.

        Args:
            offset: Quantidade de registros ignorados.
            limit: Quantidade máxima de registros retornados.
            only_active: Indica se apenas produtos ativos devem ser listados.

        Returns:
            Tupla com os produtos encontrados e o total.
        """
        ...

    async def create(self, product: Product) -> Product:
        """Persiste um novo produto.

        Args:
            product: Entidade que será gravada.

        Returns:
            Produto gravado e recarregado.
        """
        ...

    async def update(self, product: Product) -> Product:
        """Persiste alterações em um produto.

        Args:
            product: Entidade com os campos alterados.

        Returns:
            Produto atualizado e recarregado.
        """
        ...


class OrderRepository(Protocol):
    """Operações de persistência para pedidos."""

    async def get_by_id(self, order_id: int) -> Order | None:
        """Busca um pedido pelo identificador.

        Args:
            order_id: Identificador do pedido.

        Returns:
            Pedido encontrado ou ``None``.
        """
        ...

    async def lock_for_payment(self, order_id: int) -> Order | None:
        """Obtém o bloqueio usado durante a criação do pagamento.

        Args:
            order_id: Identificador do pedido.

        Returns:
            Pedido bloqueado ou ``None``.
        """
        ...

    async def add(self, order: Order) -> Order:
        """Persiste um novo pedido.

        Args:
            order: Entidade que será gravada.

        Returns:
            Pedido gravado e recarregado.
        """
        ...

    async def update(self, order: Order) -> Order:
        """Persiste alterações em um pedido.

        Args:
            order: Entidade com os campos alterados.

        Returns:
            Pedido atualizado e recarregado.
        """
        ...

    async def list_by_user(self, user_id: int, offset: int, limit: int) -> list[Order]:
        """Lista os pedidos de um usuário.

        Args:
            user_id: Identificador do usuário.
            offset: Quantidade de registros ignorados.
            limit: Quantidade máxima de registros retornados.

        Returns:
            Pedidos ordenados do mais recente para o mais antigo.
        """
        ...


class PaymentRepository(Protocol):
    """Operações de persistência para pagamentos."""

    async def create(self, payment: Payment) -> Payment:
        """Persiste um novo pagamento.

        Args:
            payment: Entidade que será gravada.

        Returns:
            Pagamento gravado e recarregado.
        """
        ...

    async def update(self, payment: Payment) -> Payment:
        """Persiste alterações em um pagamento.

        Args:
            payment: Entidade com os campos alterados.

        Returns:
            Pagamento atualizado e recarregado.
        """
        ...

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
        ...

    async def get_pending_by_order(self, order_id: int) -> Payment | None:
        """Busca o link pendente do pedido, independentemente do provedor.

        Args:
            order_id: Identificador do pedido.

        Returns:
            Pagamento pendente ou ``None``.
        """
        ...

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
        ...

    async def get_by_provider_payment_link_id(self, link_id: str) -> Payment | None:
        """Busca um pagamento pelo identificador do link.

        Args:
            link_id: Identificador do link no gateway.

        Returns:
            Pagamento encontrado ou ``None``.
        """
        ...


__all__ = [
    "OrderRepository",
    "PaymentRepository",
    "ProductRepository",
    "UserRepository",
]
