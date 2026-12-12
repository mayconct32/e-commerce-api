from fastapi import APIRouter, Depends, Request, Response, status

from app.dependencies import get_current_admin, get_product_service
from app.models.user import User
from app.rate_limit import rate_limit
from app.schemas.products import ProductCreate, ProductRead, ProductUpdate
from app.services.products import ProductService

router = APIRouter(prefix="/api/v1/products", tags=["products"])


@router.post("", response_model=ProductRead, status_code=status.HTTP_201_CREATED)
@rate_limit
async def create_product(
    request: Request,
    payload: ProductCreate,
    admin: User = Depends(get_current_admin),
    service: ProductService = Depends(get_product_service),
) -> ProductRead:
    """Cadastro de produto (ADMIN); clientes não podem criar produtos."""
    return await service.create(payload, admin.id)


@router.get("", response_model=list[ProductRead])
@rate_limit
async def list_products(
    request: Request,
    response: Response,
    skip: int = 0,
    limit: int = 50,
    service: ProductService = Depends(get_product_service),
) -> list[ProductRead]:
    """Listagem pública paginada de produtos ativos.

    O total de itens volta no header X-Total-Count, que permite ao
    cliente paginar sem expor estruturas internas da API.
    """
    products, total = await service.list(skip, limit)
    response.headers["X-Total-Count"] = str(total)
    return products


@router.get("/{product_id}", response_model=ProductRead)
@rate_limit
async def read_product(
    request: Request,
    product_id: int,
    service: ProductService = Depends(get_product_service),
) -> ProductRead:
    """Consulta pública de um produto ativo."""
    return await service.get(product_id)


@router.patch("/{product_id}", response_model=ProductRead)
@rate_limit
async def update_product(
    request: Request,
    product_id: int,
    payload: ProductUpdate,
    admin: User = Depends(get_current_admin),
    service: ProductService = Depends(get_product_service),
) -> ProductRead:
    """Atualização de produto (ADMIN)."""
    return await service.update(product_id, payload, admin.id)


@router.delete("/{product_id}", response_model=ProductRead)
@rate_limit
async def delete_product(
    request: Request,
    product_id: int,
    admin: User = Depends(get_current_admin),
    service: ProductService = Depends(get_product_service),
) -> ProductRead:
    """Exclusão lógica de produto (ADMIN): marca is_active=False.

    Histórico de pedidos mantém referência ao produto, então a
    exclusão física é evitada de propósito (integridade referencial).
    """
    return await service.deactivate(product_id, admin.id)
