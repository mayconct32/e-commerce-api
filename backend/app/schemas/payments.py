from pydantic import BaseModel, ConfigDict


class CreatePaymentLinkRequest(BaseModel):
    """Pedido que receberá o link de pagamento.

    O provedor não é escolhido pelo cliente: a aplicação usa somente o
    Stripe. Campos desconhecidos são rejeitados para que um payload
    antigo (``"provider": "razorpay"``) falhe explicitamente em vez de
    gerar silenciosamente um link Stripe.

    Valores, status e moeda também não são aceitos: são calculados no
    servidor a partir do pedido e dos produtos no banco.
    """

    model_config = ConfigDict(extra="forbid")

    order_id: int


class PaymentLinkResponse(BaseModel):
    """Dados do link gerado (ou pendente) para o pedido."""

    order_id: int
    amount: float
    currency: str
    payment_link: str
    provider_payment_link_id: str


class VerifyPaymentRequest(BaseModel):
    """Solicitação de confirmação de pagamento na volta do gateway."""

    model_config = ConfigDict(extra="forbid")

    order_id: int
    # id da sessão de checkout retornado pelo Stripe na URL de retorno.
    payment_id: str


class PaymentVerifyResponse(BaseModel):
    """Estado combinado de pagamento e pedido após a verificação."""

    order_id: int
    payment_status: str
    order_status: str
    payment_id: str
