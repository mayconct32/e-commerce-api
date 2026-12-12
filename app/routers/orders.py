from fastapi import APIRouter, Depends, Request, status

from app.dependencies import get_current_user, get_order_service
from app.models.user import User
from app.rate_limit import rate_limit
from app.schemas.orders import OrderCreate, OrderRead
from app.services.orders import OrderService

router = APIRouter(prefix="/api/v1/orders", tags=["orders"])


@router.post("", response_model=OrderRead, status_code=status.HTTP_201_CREATED)
@rate_limit
async def create_order(
    request: Request,
    payload: OrderCreate,
    current_user: User = Depends(get_current_user),
    service: OrderService = Depends(get_order_service),
) -> OrderRead:
    """Cria um pedido para o usuário autenticado.

    Args:
        request: Requisição HTTP recebida.
        payload: Itens e quantidades solicitados.
        current_user: Usuário autenticado que fará o pedido.
        service: Serviço responsável pela criação do pedido.

    Returns:
        Dados do pedido criado.

    Raises:
        InvalidOperationError: Quando um produto está indisponível.
        NotFoundError: Quando um produto não existe.
    """
    return await service.create(payload, current_user)


@router.get("", response_model=list[OrderRead])
@rate_limit
async def list_my_orders(
    request: Request,
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    service: OrderService = Depends(get_order_service),
) -> list[OrderRead]:
    """Lista os pedidos do usuário autenticado.

    Args:
        request: Requisição HTTP recebida.
        skip: Quantidade de registros ignorados.
        limit: Quantidade máxima de registros retornados.
        current_user: Usuário autenticado.
        service: Serviço responsável pela consulta.

    Returns:
        Lista paginada dos pedidos do usuário.
    """
    return await service.list_mine(current_user, skip, limit)


@router.get("/{order_id}", response_model=OrderRead)
@rate_limit
async def read_order(
    request: Request,
    order_id: int,
    current_user: User = Depends(get_current_user),
    service: OrderService = Depends(get_order_service),
) -> OrderRead:
    """Consulta um pedido permitido ao usuário.

    Args:
        request: Requisição HTTP recebida.
        order_id: Identificador do pedido.
        current_user: Usuário autenticado.
        service: Serviço responsável pela consulta.

    Returns:
        Dados do pedido encontrado.

    Raises:
        AccessDeniedError: Quando o usuário não pode acessar o pedido.
        NotFoundError: Quando o pedido não existe.
    """
    return await service.get(order_id, current_user)
