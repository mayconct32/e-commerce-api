import logging
from typing import Any, Literal

from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from app.audit import log_audit
from app.enums import OrderStatus, PaymentStatus
from app.exceptions import (
    AccessDeniedError,
    InvalidOperationError,
    NotFoundError,
    PaymentProviderUnavailableError,
)
from app.models.order import Order
from app.models.payment import Payment
from app.models.user import User, UserRole
from app.payment_providers import (
    PROVIDER_NAME,
    PaymentGatewayError,
    PaymentLinkProvider,
    ProviderPaymentDetails,
)
from app.repositories import interfaces
from app.repositories.orders import OrderRepository
from app.repositories.payments import PaymentRepository
from app.services.orders import invalidate_order_cache
from app.schemas.payments import (
    CreatePaymentLinkRequest,
    PaymentLinkResponse,
    PaymentVerifyResponse,
    VerifyPaymentRequest,
)


logger = logging.getLogger(__name__)

# nome dos eventos
_PAID_WEBHOOK_EVENTS = frozenset(
    {
        "checkout.session.completed",
        "checkout.session.async_payment_succeeded",
    }
)


_TERMINAL_UNPAID_WEBHOOK_EVENTS = frozenset(
    {
        "checkout.session.expired",
        "checkout.session.async_payment_failed",
    }
)


class PaymentService:
    """Reúne dados e operações compartilhadas pelos fluxos de pagamento."""

    def __init__(
        self,
        db: AsyncSession,
        provider: PaymentLinkProvider | None,
        cache: interfaces.CacheRepository,
    ) -> None:
        """Inicializa o serviço com sessão, provedor e cache.

        Args:
            db: Sessão assíncrona usada pelos repositórios.
            provider: Provedor de pagamento configurado, ou ``None``
                quando ele não está disponível.
            cache: Repositório de cache usado para invalidar pedidos.
        """
        self.db = db
        self.order_repository: interfaces.OrderRepository = OrderRepository(db)
        self.payment_repository: interfaces.PaymentRepository = PaymentRepository(db)
        self.provider = provider
        self.cache = cache

    def _require_provider(self) -> PaymentLinkProvider:
        """Retorna o provedor de pagamento configurado.

        Returns:
            Instância do provedor Stripe.

        Raises:
            PaymentProviderUnavailableError: Quando o provedor não está
                configurado.
        """
        if self.provider is None:
            logger.error("payment_provider_unavailable provider=%s", PROVIDER_NAME)
            log_audit(
                "payment.provider_unavailable",
                "system",
                provider=PROVIDER_NAME,
            )
            raise PaymentProviderUnavailableError("payment provider is not available")
        return self.provider

    async def _get_owned_order(self, order_id: int, current_user: User) -> Order:
        """Busca um pedido que o usuário pode acessar.

        Args:
            order_id: Identificador do pedido.
            current_user: Usuário que solicita o acesso.

        Returns:
            Entidade do pedido encontrado.

        Raises:
            AccessDeniedError: Quando o usuário não pode acessar o pedido.
            NotFoundError: Quando o pedido não existe.
        """
        order = await self.order_repository.get_by_id(order_id)
        if order is None:
            logger.warning(
                "payment_order_not_found actor_id=%s order_id=%s",
                current_user.id,
                order_id,
            )
            log_audit(
                "payment.order_not_found",
                current_user.id,
                order_id=order_id,
            )
            raise NotFoundError("order not found")
        if order.user_id != current_user.id and current_user.role != UserRole.ADMIN:
            logger.warning(
                "payment_order_access_denied actor_id=%s order_id=%s",
                current_user.id,
                order.id,
            )
            log_audit(
                "payment.order_access_denied",
                current_user.id,
                order_id=order.id,
            )
            raise AccessDeniedError("access denied")
        return order

    def _validate_order_for_payment(self, order: Order) -> None:
        """Verifica se o pedido pode receber um novo pagamento.

        Args:
            order: Pedido que será validado.

        Raises:
            InvalidOperationError: Quando o pedido não está pendente ou
                já foi pago.
        """
        if order.status != OrderStatus.PENDING.value:
            raise InvalidOperationError("payment link can be created for pending order")
        if order.payment_status == PaymentStatus.PAID.value:
            raise InvalidOperationError("order is already paid")

    async def _mark_order_paid(self, payment: Payment) -> None:
        """Marca pagamento e pedido como pagos em uma única transação.

        Args:
            payment: Registro de pagamento que será confirmado.

        Raises:
            NotFoundError: Quando o pedido associado não existe.
        """
        order = await self.order_repository.get_by_id(payment.order_id)
        if order is None:  # pragma: no cover - FK garante o pedido
            raise NotFoundError("order not found")

        payment_was_paid = payment.status == PaymentStatus.PAID.value
        payment.status = PaymentStatus.PAID.value
        order_was_paid = order.payment_status == PaymentStatus.PAID.value
        if not order_was_paid:
            order.payment_status = PaymentStatus.PAID.value
            order.status = OrderStatus.CONFIRMED.value
        if not payment_was_paid or not order_was_paid:
            await self.db.commit()
        await invalidate_order_cache(self.cache, order.id, order.user_id)

    async def _fetch_provider_details(
        self,
        provider: PaymentLinkProvider,
        payment: Payment,
    ) -> ProviderPaymentDetails:
        """Consulta no gateway o estado atual de um link já registrado.

        Args:
            provider: Provedor configurado que criou o link.
            payment: Pagamento com o identificador do link no gateway.

        Returns:
            Estado normalizado do link no provedor.

        Raises:
            PaymentProviderUnavailableError: Quando o gateway não responde.
        """
        try:
            return await run_in_threadpool(
                provider.get_payment_details, payment.provider_payment_link_id
            )
        except PaymentGatewayError as exc:
            logger.exception(
                "payment_link_status_check_failed payment_id=%s provider=%s",
                payment.id,
                payment.provider,
            )
            log_audit(
                "payment.link_status_check_failed",
                payment.user_id,
                order_id=payment.order_id,
                payment_id=payment.id,
                provider=payment.provider,
                reason="provider_error",
            )
            raise PaymentProviderUnavailableError(str(exc)) from exc

    async def _mark_payment_failed(
        self,
        payment: Payment,
        *,
        actor: int | str,
        reason: str,
    ) -> None:
        """Marca como FAILED um pagamento que não pode mais ser reutilizado.

        Só altera pagamentos ainda pendentes: um pagamento já pago nunca é
        rebaixado e um pagamento já falho permanece como está.

        Args:
            payment: Pagamento expirado, cancelado ou recusado.
            actor: Usuário ou origem que detectou o encerramento.
            reason: Motivo controlado para auditoria.
        """
        if payment.status != PaymentStatus.PENDING.value:
            return

        payment.status = PaymentStatus.FAILED.value
        await self.db.commit()
        logger.info(
            "payment_link_failed order_id=%s payment_id=%s provider=%s reason=%s",
            payment.order_id,
            payment.id,
            payment.provider,
            reason,
        )
        log_audit(
            "payment.link_failed",
            actor,
            order_id=payment.order_id,
            payment_id=payment.id,
            provider=payment.provider,
            reason=reason,
        )

    async def _refresh_pending_payment(
        self,
        provider: PaymentLinkProvider,
        payment: Payment,
        actor: int | str,
    ) -> Literal["paid", "open", "failed", "processing"]:
        """Reconcilia o estado local de um link pendente com o gateway.

        Args:
            provider: Provedor configurado que criou o link.
            payment: Pagamento pendente encontrado no banco.
            actor: Usuário que está tentando criar o novo link.

        Returns:
            ``paid`` quando o gateway confirma o pagamento, ``open`` quando
            o link ainda pode ser reutilizado, ``failed`` quando ele foi
            encerrado e pode ser substituído, ou ``processing`` quando há
            um pagamento assíncrono ainda em andamento.

        Raises:
            PaymentProviderUnavailableError: Quando o gateway não responde.
        """
        details = await self._fetch_provider_details(provider, payment)

        if details["is_paid"]:
            payment.provider_payment_id = (
                details["raw_payment_id"] or details["payment_id"]
            )
            await self._mark_order_paid(payment)
            logger.info(
                "payment_link_already_paid order_id=%s payment_id=%s provider=%s",
                payment.order_id,
                payment.id,
                payment.provider,
            )
            log_audit(
                "payment.link_already_paid",
                actor,
                order_id=payment.order_id,
                payment_id=payment.id,
                provider=payment.provider,
            )
            return "paid"

        if details["is_open"]:
            return "open"

        if details["is_terminal_unpaid"]:
            await self._mark_payment_failed(
                payment,
                actor=actor,
                reason=details["status"] or "expired_or_cancelled",
            )
            return "failed"

        return "processing"


class PaymentLinkService(PaymentService):
    """Cria ou reutiliza links de pagamento."""

    async def create_payment(
        self, current_user: User, payload: CreatePaymentLinkRequest
    ) -> PaymentLinkResponse:
        """Cria (ou reutiliza) o link de pagamento de um pedido.

        Args:
            current_user: Usuário dono do pedido.
            payload: Pedido que receberá o link.

        Returns:
            Dados do link criado ou reutilizado.

        Raises:
            AccessDeniedError: Quando o usuário não pode acessar o pedido.
            InvalidOperationError: Quando o pedido não pode receber pagamento.
            NotFoundError: Quando o pedido não existe.
            PaymentProviderUnavailableError: Quando o gateway falha.
        """
        order = await self._get_owned_order(payload.order_id, current_user)
        await self.db.commit()
        order = await self.order_repository.lock_for_payment(order.id)
        if order is None:
            raise NotFoundError("order not found")

        try:
            self._validate_order_for_payment(order)
        except InvalidOperationError:
            logger.warning(
                "payment_link_creation_rejected actor_id=%s order_id=%s",
                current_user.id,
                order.id,
            )
            log_audit(
                "payment.link_creation_rejected",
                current_user.id,
                order_id=order.id,
                provider=PROVIDER_NAME,
                reason="order_not_payable",
            )
            raise

        provider = self._require_provider()
        existing_payment = await self.payment_repository.get_pending_by_order(order.id)
        if existing_payment is not None:
            state = await self._refresh_pending_payment(
                provider, existing_payment, current_user.id
            )
            if state == "paid":
                logger.warning(
                    "payment_link_creation_rejected actor_id=%s order_id=%s payment_id=%s reason=order_already_paid",
                    current_user.id,
                    order.id,
                    existing_payment.id,
                )
                log_audit(
                    "payment.link_creation_rejected",
                    current_user.id,
                    order_id=order.id,
                    payment_id=existing_payment.id,
                    provider=PROVIDER_NAME,
                    reason="order_already_paid",
                )
                raise InvalidOperationError("order is already paid")
            if state == "open":
                logger.info(
                    "payment_link_reused order_id=%s payment_id=%s provider=%s",
                    order.id,
                    existing_payment.id,
                    PROVIDER_NAME,
                )
                log_audit(
                    "payment.link_reused",
                    current_user.id,
                    order_id=order.id,
                    payment_id=existing_payment.id,
                    provider=PROVIDER_NAME,
                )
                return PaymentLinkResponse(
                    order_id=order.id,
                    amount=existing_payment.amount_cents / 100,
                    currency=existing_payment.currency,
                    payment_link=existing_payment.payment_link_uri,
                    provider_payment_link_id=existing_payment.provider_payment_link_id,
                )
            if state == "processing":
                # Enquanto um está processando, nao cria outro. Criar outro 
                # link geraria cobrança duplicada se o primeiro for confirmado 
                # depois.
                logger.warning(
                    "payment_link_creation_rejected actor_id=%s order_id=%s payment_id=%s reason=payment_processing",
                    current_user.id,
                    order.id,
                    existing_payment.id,
                )
                log_audit(
                    "payment.link_creation_rejected",
                    current_user.id,
                    order_id=order.id,
                    payment_id=existing_payment.id,
                    provider=PROVIDER_NAME,
                    reason="payment_processing",
                )
                raise InvalidOperationError("payment is being processed")
            # state == "failed": o link encerrado já foi marcado FAILED; a
            # tentativa segue para a criação de um novo link.

        try:
            await self.db.commit()
            provider_response = await run_in_threadpool(
                provider.create_payment_link,
                order_id=order.id,
                amount_cents=order.total_cents,
                user_name=current_user.full_name,
                user_email=current_user.email,
            )
        except PaymentGatewayError as exc:
            logger.exception("payment link creation failed for order %s", order.id)
            log_audit(
                "payment.link_creation_failed",
                current_user.id,
                order_id=order.id,
                provider=PROVIDER_NAME,
                reason="provider_error",
            )
            raise PaymentProviderUnavailableError(str(exc)) from exc

        payment = Payment(
            order_id=order.id,
            user_id=current_user.id,
            provider=PROVIDER_NAME,
            amount_cents=order.total_cents,
            currency="BRL",
            status=PaymentStatus.PENDING.value,
            payment_link_uri=provider_response["payment_link"],
            provider_payment_link_id=provider_response["provider_payment_link_id"],
        )
        db_payment = await self.payment_repository.create(payment)
        logger.info(
            "payment_link_created order_id=%s payment_id=%s provider=%s",
            order.id,
            db_payment.id,
            PROVIDER_NAME,
        )
        log_audit(
            "payment.link_created",
            current_user.id,
            order_id=order.id,
            payment_id=db_payment.id,
            provider=PROVIDER_NAME,
        )

        return PaymentLinkResponse(
            order_id=order.id,
            amount=db_payment.amount_cents / 100,
            currency=db_payment.currency,
            payment_link=db_payment.payment_link_uri,
            provider_payment_link_id=db_payment.provider_payment_link_id,
        )


class PaymentVerificationService(PaymentService):
    """Verifica pagamentos diretamente no gateway."""

    async def verify_payment(
        self, current_user: User, payload: VerifyPaymentRequest
    ) -> PaymentVerifyResponse:
        """Verifica o pagamento solicitado pelo cliente.

        Args:
            current_user: Usuário dono do pedido.
            payload: Pedido e identificador da sessão consultados.

        Returns:
            Estado do pagamento e do pedido após a verificação.

        Raises:
            AccessDeniedError: Quando o usuário não pode acessar o pedido
                ou o pagamento pertence a outro usuário.
            InvalidOperationError: Quando os dados não correspondem ao
                pagamento registrado.
            NotFoundError: Quando o pagamento não existe.
            PaymentProviderUnavailableError: Quando o gateway falha.
        """
        order = await self._get_owned_order(payload.order_id, current_user)
        provider = self._require_provider()
        payment = await self.payment_repository.get_by_order(order.id)
        if payment is None:
            logger.warning(
                "payment_verification_rejected actor_id=%s order_id=%s reason=payment_not_found",
                current_user.id,
                order.id,
            )
            log_audit(
                "payment.verification_rejected",
                current_user.id,
                order_id=order.id,
                provider=PROVIDER_NAME,
                reason="payment_not_found",
            )
            raise NotFoundError("payment not found")

        # Idempotência: pedido já pago retorna o estado atual sem reprocessar.
        if payment.status == PaymentStatus.PAID.value:
            logger.info(
                "payment_verification_already_paid actor_id=%s order_id=%s payment_id=%s",
                current_user.id,
                order.id,
                payment.id,
            )
            log_audit(
                "payment.verification_already_paid",
                current_user.id,
                order_id=order.id,
                payment_id=payment.id,
                provider=PROVIDER_NAME,
            )
            return PaymentVerifyResponse(
                order_id=order.id,
                payment_status=PaymentStatus.PAID.value,
                order_status=order.status,
                payment_id=payment.provider_payment_id or payload.payment_id,
            )

        try:
            await self.db.commit()
            provider_payment = await run_in_threadpool(
                provider.get_payment_details, payload.payment_id
            )
        except PaymentGatewayError as exc:
            logger.exception("payment verification failed for order %s", order.id)
            log_audit(
                "payment.verification_failed",
                current_user.id,
                order_id=order.id,
                payment_id=payment.id,
                provider=PROVIDER_NAME,
                reason="provider_error",
            )
            raise PaymentProviderUnavailableError(str(exc)) from exc

        # O pagamento consultado precisa ser exatamente o link gerado para
        # este pedido. Se o id pertence a outro usuário, é tentativa de usar
        # sessão alheia (403); se é do próprio usuário em outro pedido, é
        # uso indevido do recurso (400).
        if provider_payment["payment_id"] != payment.provider_payment_link_id:
            other_payment = await self.payment_repository.get_by_provider_payment_link_id(
                provider_payment["payment_id"]
            )
            if other_payment is not None and other_payment.user_id != current_user.id:
                log_audit(
                    "payment.verification_rejected",
                    current_user.id,
                    order_id=order.id,
                    payment_id=other_payment.id,
                    provider=PROVIDER_NAME,
                    reason="payment_owned_by_another_user",
                )
                logger.warning(
                    "user %s tried to verify payment %s of user %s (order %s)",
                    current_user.id,
                    provider_payment["payment_id"],
                    other_payment.user_id,
                    order.id,
                )
                raise AccessDeniedError("payment does not belong to this user")
            log_audit(
                "payment.verification_rejected",
                current_user.id,
                order_id=order.id,
                payment_id=payment.id,
                provider=PROVIDER_NAME,
                reason="payment_order_mismatch",
            )
            logger.warning(
                "payment id mismatch: expected %s got %s (order %s)",
                payment.provider_payment_link_id,
                provider_payment["payment_id"],
                order.id,
            )
            raise InvalidOperationError("payment does not belong to this order")

        if provider_payment["is_paid"]:
            # Valor (centavos) e moeda confirmados pelo gateway devem
            # corresponder ao cobrado e registrado pelo servidor;
            # divergentes indicam manipulação ou cobrança errada.
            if int(provider_payment["amount_cents"]) != int(payment.amount_cents):
                log_audit(
                    "payment.verification_rejected",
                    current_user.id,
                    order_id=order.id,
                    payment_id=payment.id,
                    provider=PROVIDER_NAME,
                    reason="amount_mismatch",
                )
                logger.warning(
                    "payment amount mismatch: expected %s got %s (order %s)",
                    payment.amount_cents,
                    provider_payment["amount_cents"],
                    order.id,
                )
                raise InvalidOperationError("payment amount does not match order amount")
            currency = str(provider_payment["currency"] or "").upper()
            if currency and currency != payment.currency:
                log_audit(
                    "payment.verification_rejected",
                    current_user.id,
                    order_id=order.id,
                    payment_id=payment.id,
                    provider=PROVIDER_NAME,
                    reason="currency_mismatch",
                )
                logger.warning(
                    "payment currency mismatch: expected %s got %s (order %s)",
                    payment.currency,
                    currency,
                    order.id,
                )
                raise InvalidOperationError(
                    "payment currency does not match order currency"
                )
        elif (
            provider_payment["is_terminal_unpaid"]
            or payment.status == PaymentStatus.FAILED.value
        ):
            # Link expirado/cancelado/recusado: encerra a tentativa para
            # permitir um novo link. Um pagamento já PAID é tratado antes
            # e nunca chega aqui.
            if payment.status == PaymentStatus.PENDING.value:
                await self._mark_payment_failed(
                    payment,
                    actor=current_user.id,
                    reason=provider_payment["status"] or "expired_or_cancelled",
                )
            logger.warning(
                "payment_verification_rejected actor_id=%s order_id=%s payment_id=%s reason=link_expired_or_cancelled",
                current_user.id,
                order.id,
                payment.id,
            )
            log_audit(
                "payment.verification_rejected",
                current_user.id,
                order_id=order.id,
                payment_id=payment.id,
                provider=PROVIDER_NAME,
                reason="link_expired_or_cancelled",
            )
            raise InvalidOperationError("payment link expired or cancelled")
        elif provider_payment["is_open"]:
            logger.warning(
                "payment_verification_rejected actor_id=%s order_id=%s reason=payment_not_completed",
                current_user.id,
                order.id,
            )
            log_audit(
                "payment.verification_rejected",
                current_user.id,
                order_id=order.id,
                payment_id=payment.id,
                provider=PROVIDER_NAME,
                reason="payment_not_completed",
            )
            raise InvalidOperationError("payment not completed")
        else:
            logger.warning(
                "payment_verification_rejected actor_id=%s order_id=%s payment_id=%s reason=payment_processing",
                current_user.id,
                order.id,
                payment.id,
            )
            log_audit(
                "payment.verification_rejected",
                current_user.id,
                order_id=order.id,
                payment_id=payment.id,
                provider=PROVIDER_NAME,
                reason="payment_processing",
            )
            raise InvalidOperationError("payment is being processed")

        payment.provider_payment_id = (
            provider_payment["raw_payment_id"] or provider_payment["payment_id"]
        )
        await self._mark_order_paid(payment)
        logger.info(
            "payment_verified actor_id=%s order_id=%s payment_id=%s",
            current_user.id,
            order.id,
            payment.id,
        )
        log_audit(
            "payment.verified",
            current_user.id,
            order_id=order.id,
            payment_id=payment.id,
            provider=PROVIDER_NAME,
        )

        return PaymentVerifyResponse(
            order_id=order.id,
            payment_status=PaymentStatus.PAID.value,
            order_status=order.status,
            payment_id=payment.provider_payment_id or "",
        )


class PaymentWebhookService(PaymentService):
    """Processa eventos de webhook já validados por assinatura."""

    async def handle_webhook(self, event: dict[str, Any]) -> dict[str, str]:
        """Processa evento de webhook já validado por assinatura.

        Args:
            event: Conteúdo do webhook já validado.

        Returns:
            Resultado do processamento, como ``processed`` ou ``ignored``.
        """
        obj = event.get("data", {}).get("object", {})
        link_id = str(obj.get("id") or "")
        event_type = str(event.get("type") or "")
        session_status = str(obj.get("status") or "")
        # Confirma apenas eventos de sucesso do Checkout com pagamento
        # efetivamente recebido; pagamentos assíncronos só são confirmados
        # quando o Stripe avisa que o valor foi capturado.
        paid = (
            event_type in _PAID_WEBHOOK_EVENTS
            and obj.get("payment_status") == "paid"
        )
        # "expired" é o estado terminal de uma Checkout Session não paga;
        # a falha de pagamento assíncrono também encerra a tentativa.
        terminal_unpaid = (
            event_type in _TERMINAL_UNPAID_WEBHOOK_EVENTS
            or session_status == "expired"
        )
        terminal_reason = (
            "async_payment_failed"
            if event_type == "checkout.session.async_payment_failed"
            else "expired"
        )
        amount_cents = obj.get("amount_total")
        currency = str(obj.get("currency") or "").upper()
        raw_payment_id = obj.get("payment_intent")

        if not link_id:
            # Evento sem referência ao link: nada a processar com segurança.
            logger.warning(
                "payment_webhook_ignored provider=%s reason=missing_payment_reference",
                PROVIDER_NAME,
            )
            log_audit(
                "payment.webhook_ignored",
                f"provider:{PROVIDER_NAME}",
                provider=PROVIDER_NAME,
                reason="missing_payment_reference",
            )
            return {"status": "ignored"}

        payment = await self.payment_repository.get_by_provider_payment_link_id(link_id)
        if payment is None:
            # Evento de um link que não é desta aplicação (outro ambiente,
            # outra integração ou registro removido). Responde 200 para o
            # gateway não reenviar por dias; o ocorrido fica registrado.
            logger.warning(
                "webhook %s for unknown payment link %s ignored",
                event_type,
                link_id,
            )
            log_audit(
                "payment.webhook_ignored",
                f"provider:{PROVIDER_NAME}",
                provider=PROVIDER_NAME,
                reason="unknown_payment",
            )
            return {"status": "ignored"}

        # A sessão pertence ao pedido gravado no registro de pagamento; se
        # o evento trouxer metadados de pedido, eles precisam concordar.
        metadata = obj.get("metadata")
        metadata_order_id = (
            metadata.get("order_id") if isinstance(metadata, dict) else None
        )
        if metadata_order_id is not None and str(metadata_order_id) != str(
            payment.order_id
        ):
            logger.warning(
                "payment_webhook_rejected provider=%s order_id=%s payment_id=%s reason=order_mismatch",
                PROVIDER_NAME,
                payment.order_id,
                payment.id,
            )
            log_audit(
                "payment.webhook_rejected",
                f"provider:{PROVIDER_NAME}",
                order_id=payment.order_id,
                payment_id=payment.id,
                provider=PROVIDER_NAME,
                reason="order_mismatch",
            )
            return {"status": "order_mismatch"}

        if payment.status == PaymentStatus.PAID.value:
            logger.info(
                "payment_webhook_duplicate provider=%s order_id=%s payment_id=%s",
                PROVIDER_NAME,
                payment.order_id,
                payment.id,
            )
            log_audit(
                "payment.webhook_duplicate",
                f"provider:{PROVIDER_NAME}",
                order_id=payment.order_id,
                payment_id=payment.id,
                provider=PROVIDER_NAME,
            )
            return {"status": "already_processed"}

        if terminal_unpaid and not paid:
            if payment.status == PaymentStatus.FAILED.value:
                logger.info(
                    "payment_webhook_duplicate provider=%s order_id=%s payment_id=%s reason=link_already_failed",
                    PROVIDER_NAME,
                    payment.order_id,
                    payment.id,
                )
                log_audit(
                    "payment.webhook_duplicate",
                    f"provider:{PROVIDER_NAME}",
                    order_id=payment.order_id,
                    payment_id=payment.id,
                    provider=PROVIDER_NAME,
                    reason="link_already_failed",
                )
                return {"status": "already_processed"}

            await self._mark_payment_failed(
                payment,
                actor=f"provider:{PROVIDER_NAME}",
                reason=terminal_reason,
            )
            logger.info(
                "payment_webhook_link_failed provider=%s order_id=%s payment_id=%s reason=%s",
                PROVIDER_NAME,
                payment.order_id,
                payment.id,
                terminal_reason,
            )
            return {"status": "processed"}

        if not paid:
            # Outros eventos (criados, pagamento assíncrono ainda em
            # andamento) são apenas reconhecidos, sem mudar o estado.
            logger.info(
                "payment_webhook_ignored provider=%s order_id=%s payment_id=%s",
                PROVIDER_NAME,
                payment.order_id,
                payment.id,
            )
            log_audit(
                "payment.webhook_ignored",
                f"provider:{PROVIDER_NAME}",
                order_id=payment.order_id,
                payment_id=payment.id,
                provider=PROVIDER_NAME,
                reason="payment_not_paid",
            )
            return {"status": "ignored"}

        # Defesa em profundidade: mesmo com assinatura válida o valor do
        # evento precisa bater com o valor registrado no servidor.
        if amount_cents is not None and int(amount_cents) != int(payment.amount_cents):
            log_audit(
                "payment.webhook_rejected",
                f"provider:{PROVIDER_NAME}",
                order_id=payment.order_id,
                payment_id=payment.id,
                provider=PROVIDER_NAME,
                reason="amount_mismatch",
            )
            logger.warning(
                "webhook amount mismatch: expected %s got %s (payment %s)",
                payment.amount_cents,
                amount_cents,
                link_id,
            )
            return {"status": "amount_mismatch"}
        if currency and currency != payment.currency:
            log_audit(
                "payment.webhook_rejected",
                f"provider:{PROVIDER_NAME}",
                order_id=payment.order_id,
                payment_id=payment.id,
                provider=PROVIDER_NAME,
                reason="currency_mismatch",
            )
            logger.warning(
                "webhook currency mismatch: expected %s got %s (payment %s)",
                payment.currency,
                currency,
                link_id,
            )
            return {"status": "currency_mismatch"}

        payment.provider_payment_id = str(raw_payment_id or link_id)
        await self._mark_order_paid(payment)
        logger.info(
            "payment_webhook_processed provider=%s order_id=%s payment_id=%s",
            PROVIDER_NAME,
            payment.order_id,
            payment.id,
        )
        log_audit(
            "payment.webhook_processed",
            f"provider:{PROVIDER_NAME}",
            order_id=payment.order_id,
            payment_id=payment.id,
            provider=PROVIDER_NAME,
        )

        return {"status": "processed"}
