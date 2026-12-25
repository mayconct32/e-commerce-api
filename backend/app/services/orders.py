import logging

from pydantic import ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit import log_audit
from app.enums import OrderStatus
from app.exceptions import AccessDeniedError, InvalidOperationError, NotFoundError
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.models.user import User, UserRole
from app.repositories import interfaces
from app.repositories.orders import OrderRepository
from app.repositories.products import ProductRepository
from app.schemas.orders import OrderCreate, OrderRead
from app.schemas.products import cents_to_brl


logger = logging.getLogger(__name__)

_ORDER_ITEM_KEY = "orders:item:{order_id}"
_ORDER_LIST_KEY = "orders:list:{user_id}:{offset}:{limit}"
_ORDER_LIST_PATTERN = "orders:list:{user_id}:*"
_ORDER_ITEM_TTL = 60
_ORDER_LIST_TTL = 30


async def invalidate_order_cache(
    cache: interfaces.CacheRepository,
    order_id: int,
    user_id: int,
) -> None:
    """Invalida o item e as listagens de pedidos de um usuário."""
    await cache.delete(_ORDER_ITEM_KEY.format(order_id=order_id))
    await cache.delete_pattern(_ORDER_LIST_PATTERN.format(user_id=user_id))


class OrderService:
    """Cria e consulta pedidos.

    O preço e o total são calculados no servidor a partir dos produtos
    cadastrados, sem confiar nos valores enviados pelo cliente.
    """

    def __init__(
        self,
        db: AsyncSession,
        cache: interfaces.CacheRepository,
    ) -> None:
        """Inicializa o serviço com a sessão do banco e o cache.

        Args:
            db: Sessão assíncrona usada pelos repositórios.
            cache: Repositório de cache usado nas consultas.
        """
        self.order_repository: interfaces.OrderRepository = OrderRepository(db)
        self.product_repository: interfaces.ProductRepository = ProductRepository(db)
        self.cache = cache

    @staticmethod
    def _item_key(order_id: int) -> str:
        """Monta a chave de cache de um pedido."""
        return _ORDER_ITEM_KEY.format(order_id=order_id)

    @staticmethod
    def _list_key(user_id: int, offset: int, limit: int) -> str:
        """Monta a chave de cache de uma página de pedidos do usuário."""
        return _ORDER_LIST_KEY.format(user_id=user_id, offset=offset, limit=limit)

    async def _get_cached_order(self, key: str) -> OrderRead | None:
        """Recupera um pedido do cache, descartando payloads inválidos."""
        cached = await self.cache.get(key)
        if cached is None:
            return None
        try:
            return OrderRead.model_validate(cached)
        except (TypeError, ValueError, ValidationError):
            logger.warning("order_cache_invalid key=%s", key)
            await self.cache.delete(key)
            return None

    async def _get_cached_list(self, key: str) -> list[OrderRead] | None:
        """Recupera uma listagem de pedidos do cache."""
        cached = await self.cache.get(key)
        if cached is None:
            return None
        try:
            if not isinstance(cached, list):
                raise ValueError("cache payload must be a list")
            return [OrderRead.model_validate(item) for item in cached]
        except (TypeError, ValueError, ValidationError):
            logger.warning("order_list_cache_invalid key=%s", key)
            await self.cache.delete(key)
            return None

    def _ensure_order_access(
        self,
        order_id: int,
        owner_id: int,
        current_user: User,
    ) -> None:
        """Garante que o ator pode consultar o pedido."""
        if owner_id != current_user.id and current_user.role != UserRole.ADMIN:
            logger.warning(
                "order_read_denied actor_id=%s order_id=%s",
                current_user.id,
                order_id,
            )
            log_audit(
                "order.read_denied",
                current_user.id,
                order_id=order_id,
            )
            raise AccessDeniedError("access denied")

    @staticmethod
    def _to_read(order: Order) -> OrderRead:
        """Converte um pedido em seu schema de resposta.

        Args:
            order: Entidade do pedido com seus itens.

        Returns:
            Dados do pedido preparados para a API.
        """
        items = [
            {
                "product_id": item.product_id,
                "quantity": int(item.quantity),
                "unit_price": cents_to_brl(int(item.unit_price_cents)),
            }
            for item in order.items
        ]
        return OrderRead.model_validate(
            {
                "id": order.id,
                "user_id": order.user_id,
                "status": order.status,
                "payment_status": order.payment_status,
                "total": cents_to_brl(int(order.total_cents)),
                "created_at": order.created_at,
                "items": items,
            }
        )

    async def create(self, payload: OrderCreate, current_user: User) -> OrderRead:
        """Cria um pedido com preços obtidos do banco.

        Args:
            payload: Itens e quantidades solicitados.
            current_user: Usuário que está criando o pedido.

        Returns:
            Dados do pedido criado.

        Raises:
            InvalidOperationError: Quando um produto está indisponível.
            NotFoundError: Quando um produto não existe.
        """
        # Tentar resolver todos os produtos primeiro: se algum faltar,
        # nada é gravado (transação única, sem pedido parcial).
        product_ids = [item.product_id for item in payload.items]
        products: dict[int, Product] = {}
        for product_id in dict.fromkeys(product_ids):
            product = await self.product_repository.get_by_id(product_id)
            if product is not None:
                products[product.id] = product

        quantities: dict[int, int] = {}
        for item in payload.items:
            product = products.get(item.product_id)
            if product is None:
                raise NotFoundError(f"product {item.product_id} not found")
            if not product.is_active:
                raise InvalidOperationError(
                    f"product {item.product_id} is not available"
                )
            quantities[item.product_id] = quantities.get(item.product_id, 0) + item.quantity

        total_cents = 0
        order = Order(user_id=current_user.id, status=OrderStatus.PENDING.value, payment_status="PENDING")
        for product_id, quantity in quantities.items():
            product = products[product_id]
            # Preço do banco no momento da compra (snapshot).
            total_cents += int(product.price_cents) * quantity
            order.items.append(
                OrderItem(
                    product_id=product_id,
                    quantity=quantity,
                    unit_price_cents=int(product.price_cents),
                )
            )
        order.total_cents = total_cents

        created = await self.order_repository.add(order)
        logger.info(
            "order_created order_id=%s user_id=%s",
            created.id,
            current_user.id,
        )
        log_audit(
            "order.created",
            current_user.id,
            order_id=created.id,
        )
        await self.cache.delete_pattern(
            _ORDER_LIST_PATTERN.format(user_id=current_user.id)
        )
        return self._to_read(created)

    async def get_owned_order(self, order_id: int, current_user: User) -> Order:
        """Busca um pedido que o usuário pode consultar.

        Args:
            order_id: Identificador do pedido.
            current_user: Usuário que solicita a consulta.

        Returns:
            Entidade do pedido encontrado.

        Raises:
            AccessDeniedError: Quando o usuário não pode acessar o pedido.
            NotFoundError: Quando o pedido não existe.
        """
        order = await self.order_repository.get_by_id(order_id)
        if order is None:
            logger.warning(
                "order_read_not_found actor_id=%s order_id=%s",
                current_user.id,
                order_id,
            )
            log_audit(
                "order.read_not_found",
                current_user.id,
                order_id=order_id,
            )
            raise NotFoundError("order not found")
        self._ensure_order_access(order.id, order.user_id, current_user)
        return order

    async def get(self, order_id: int, current_user: User) -> OrderRead:
        """Consulta um pedido permitido ao usuário.

        Args:
            order_id: Identificador do pedido.
            current_user: Usuário que solicita a consulta.

        Returns:
            Dados do pedido encontrado.

        Raises:
            AccessDeniedError: Quando o usuário não pode acessar o pedido.
            NotFoundError: Quando o pedido não existe.
        """
        key = self._item_key(order_id)
        cached = await self._get_cached_order(key)
        if cached is not None:
            self._ensure_order_access(cached.id, cached.user_id, current_user)
            result = cached
        else:
            order = await self.get_owned_order(order_id, current_user)
            result = self._to_read(order)
            await self.cache.insert(
                key,
                result.model_dump(mode="json"),
                ttl=_ORDER_ITEM_TTL,
            )
        logger.info(
            "order_read actor_id=%s order_id=%s",
            current_user.id,
            result.id,
        )
        log_audit(
            "order.read",
            current_user.id,
            order_id=result.id,
        )
        return result

    async def list_mine(self, current_user: User, offset: int, limit: int) -> list[OrderRead]:
        """Lista os pedidos do usuário autenticado.

        Args:
            current_user: Usuário cujo histórico será consultado.
            offset: Quantidade de registros ignorados.
            limit: Quantidade máxima de registros retornados.

        Returns:
            Lista paginada dos pedidos do usuário.
        """
        key = self._list_key(current_user.id, offset, limit)
        cached = await self._get_cached_list(key)
        if cached is not None:
            orders_read = cached
        else:
            orders = await self.order_repository.list_by_user(
                current_user.id, offset, limit
            )
            orders_read = [self._to_read(order) for order in orders]
            await self.cache.insert(
                key,
                [order.model_dump(mode="json") for order in orders_read],
                ttl=_ORDER_LIST_TTL,
            )
        logger.info(
            "orders_listed actor_id=%s count=%s",
            current_user.id,
            len(orders_read),
        )
        log_audit(
            "orders.listed",
            current_user.id,
            count=len(orders_read),
            offset=offset,
            limit=limit,
        )
        return orders_read
