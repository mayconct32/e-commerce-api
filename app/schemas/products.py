from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


def brl_to_cents(price: float) -> int:
    """Converte um valor em reais para centavos.

    Args:
        price: Valor em reais.

    Returns:
        Valor arredondado em centavos.
    """
    return int(round(price * 100))


def cents_to_brl(cents: int) -> float:
    """Converte um valor em centavos para reais.

    Args:
        cents: Valor em centavos.

    Returns:
        Valor em reais.
    """
    return cents / 100


class ProductCreate(BaseModel):
    """Payload de criação de produto (entrada em reais, guarda em centavos)."""

    name: str = Field(min_length=1, max_length=140)
    description: str | None = Field(default=None, max_length=2000)
    # Preço informado em reais (ex.: 19.90); convertido para centavos.
    price: float = Field(gt=0, le=100_000)


class ProductUpdate(BaseModel):
    """Payload de atualização parcial; campos ausentes não são alterados."""

    name: str | None = Field(default=None, min_length=1, max_length=140)
    description: str | None = Field(default=None, max_length=2000)
    price: float | None = Field(default=None, gt=0, le=100_000)
    is_active: bool | None = None


class ProductRead(BaseModel):
    """Produto devolvido nas respostas da API (preço em reais)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str | None
    price: float
    is_active: bool
    created_at: datetime
