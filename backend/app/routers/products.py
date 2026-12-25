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
    """Cadastra um produto como administrador.

    Args:
        request: Requisição HTTP recebida.
        payload: Dados do produto.
        admin: Administrador autenticado.
        service: Serviço responsável pelo cadastro.

    Returns:
        Dados do produto criado.
    """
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
    """Lista produtos ativos com paginação.

    Args:
        request: Requisição HTTP recebida.
        response: Resposta usada para enviar o total no header.
        skip: Quantidade de registros ignorados.
        limit: Quantidade máxima de registros retornados.
        service: Serviço responsável pela consulta.

    Returns:
        Lista de produtos ativos.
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
    """Consulta um produto ativo.

    Args:
        request: Requisição HTTP recebida.
        product_id: Identificador do produto.
        service: Serviço responsável pela consulta.

    Returns:
        Dados do produto encontrado.

    Raises:
        NotFoundError: Quando o produto não existe.
    """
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
    """Atualiza um produto como administrador.

    Args:
        request: Requisição HTTP recebida.
        product_id: Identificador do produto.
        payload: Campos que serão alterados.
        admin: Administrador autenticado.
        service: Serviço responsável pela atualização.

    Returns:
        Dados do produto atualizado.

    Raises:
        NotFoundError: Quando o produto não existe.
    """
    return await service.update(product_id, payload, admin.id)


@router.delete("/{product_id}", response_model=ProductRead)
@rate_limit
async def delete_product(
    request: Request,
    product_id: int,
    admin: User = Depends(get_current_admin),
    service: ProductService = Depends(get_product_service),
) -> ProductRead:
    """Desativa um produto como administrador.

    Args:
        request: Requisição HTTP recebida.
        product_id: Identificador do produto.
        admin: Administrador autenticado.
        service: Serviço responsável pela desativação.

    Returns:
        Dados do produto desativado.

    Raises:
        NotFoundError: Quando o produto não existe.
    """
    return await service.deactivate(product_id, admin.id)
