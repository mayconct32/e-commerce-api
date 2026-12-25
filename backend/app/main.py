import logging
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from logging.handlers import RotatingFileHandler
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.cache import redis_lifespan
from app.database import database_lifespan
from app.error_handlers import register_exception_handlers
from app.routers import orders, payments, products, users, webhooks
from app.config import get_settings


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)

audit_log_path = Path(__file__).resolve().parent.parent / "logs" / "audit.log"
audit_log_path.parent.mkdir(parents=True, exist_ok=True) # cria diretório

audit_logger = logging.getLogger("app.audit")
if not audit_logger.handlers: # verifica se tem um destino configurado
    audit_handler = RotatingFileHandler(
        audit_log_path,
        maxBytes=10 * 1024 * 1024, # 10 mb o máximo
        backupCount=10, # quando atinigr 10 mb, começa um novo arquivo. backupCount 
        #armazena até 10 arquivos antigos 
        encoding="utf-8",
    )
    audit_handler.setFormatter(
        logging.Formatter("%(asctime)s %(levelname)s %(name)s %(message)s")
    )
    audit_logger.addHandler(audit_handler)
audit_logger.setLevel(logging.INFO)
audit_logger.propagate = False


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Coordena o ciclo de vida dos recursos da aplicação.

    Args:
        app: Instância FastAPI em inicialização.

    Yields:
        Controle para executar a aplicação.
    """
    async with database_lifespan():
        async with redis_lifespan() as redis:
            app.state.redis = redis
            yield


def create_app() -> FastAPI:
    """Cria a aplicação FastAPI com routers e handlers.

    Returns:
        Instância FastAPI configurada.
    """
    app = FastAPI(
        title="Payment E-commerce API",
        version="0.2.0",
        description=(
            "E-commerce com pedidos e pagamentos via Stripe Checkout. "
            "Autenticação Bearer JWT; valores sempre calculados no servidor."
        ),
        lifespan=lifespan,
    )
    register_exception_handlers(app)

    settings = get_settings()

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.origins,
        allow_credentials=True,
        allow_methods=["PUT", "GET", "POST", "DELETE", "PATCH"],
        allow_headers=["Authorization", "Content-Type"],
        expose_headers=["X-Total-Count"],
    )

    app.include_router(users.router)
    app.include_router(users.legacy_auth_router)
    app.include_router(products.router)
    app.include_router(orders.router)
    app.include_router(payments.router)
    app.include_router(webhooks.router)
    return app


app = create_app()
