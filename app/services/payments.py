import logging
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from app.audit import log_audit
from app.enums import OrderStatus, PaymentProviderEnum, PaymentStatus
from app.exceptions import (
    AccessDeniedError,
    InvalidOperationError,
    NotFoundError,
    PaymentProviderUnavailableError,
)
from app.models.order import Order
from app.models.payment import Payment
from app.models.user import User, UserRole
from app.payment_providers import PaymentGatewayError, PaymentLinkProvider
from app.repositories import interfaces
from app.repositories.orders import OrderRepository
from app.repositories.payments import PaymentRepository
from app.schemas.payments import (
    CreatePaymentLinkRequest,
    PaymentLinkResponse,
    PaymentVerifyResponse,
    VerifyPaymentRequest,
)


logger = logging.getLogger(__name__)


class PaymentService:
    """Reúne dados e operações compartilhadas pelos fluxos de pagamento."""

    def __init__(
        self,
        db: AsyncSession,
        providers: dict[PaymentProviderEnum, PaymentLinkProvider],
    ) -> None:
        """Inicializa o serviço com sessão e provedores.

        Args:
            db: Sessão assíncrona usada pelos repositórios.
            providers: Provedores disponíveis por enumeração.
        """
        self.db = db
        self.order_repository: interfaces.OrderRepository = OrderRepository(db)
        self.payment_repository: interfaces.PaymentRepository = PaymentRepository(db)
        self.providers = providers

    def _provider_for(self, provider: PaymentProviderEnum) -> PaymentLinkProvider:
        """Retorna o provedor solicitado quando ele está configurado.

        Args:
            provider: Provedor solicitado.

        Returns:
            Instância do provedor configurado.

        Raises:
            PaymentProviderUnavailableError: Quando o provedor não está
                configurado.
        """
        provider_instance = self.providers.get(provider)
        if provider_instance is None:
            logger.error("payment_provider_unavailable provider=%s", provider.value)
            log_audit(
                "payment.provider_unavailable",
                "system",
                provider=provider.value,
            )
            raise PaymentProviderUnavailableError("payment provider is not available")
        return provider_instance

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

        if order.payment_status != PaymentStatus.PAID.value:
            # Um único commit cobre payment + order (integridade: os dois
            # estados mudam juntos ou nenhum muda).
            payment.status = PaymentStatus.PAID.value
            order.payment_status = PaymentStatus.PAID.value
            order.status = OrderStatus.CONFIRMED.value
            await self.db.commit()
            logger.info(
                "payment_confirmed order_id=%s payment_id=%s provider=%s",
                order.id,
                payment.id,
                payment.provider,
            )


class PaymentLinkService(PaymentService):
    """Cria ou reutiliza links de pagamento."""

    async def create_payment(
        self, current_user: User, payload: CreatePaymentLinkRequest
    ) -> PaymentLinkResponse:
        """Cria (ou reutiliza) o link de pagamento de um pedido.

        Args:
            current_user: Usuário dono do pedido.
            payload: Pedido e provedor usados na criação.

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
                provider=payload.provider.value,
                reason="order_not_payable",
            )
            raise

        existing_payment = await self.payment_repository.get_pending_by_order_and_provider(
            order.id, payload.provider.value
        )
        if existing_payment is not None:
            logger.info(
                "payment_link_reused order_id=%s provider=%s",
                order.id,
                payload.provider.value,
            )
            log_audit(
                "payment.link_reused",
                current_user.id,
                order_id=order.id,
                provider=payload.provider.value,
            )
            return PaymentLinkResponse(
                order_id=order.id,
                provider=payload.provider,
                amount=existing_payment.amount_cents / 100,
                currency=existing_payment.currency,
                payment_link=existing_payment.payment_link_uri,
                provider_payment_link_id=existing_payment.provider_payment_link_id,
            )

        provider = self._provider_for(payload.provider)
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
                provider=payload.provider.value,
                reason="provider_error",
            )
            raise PaymentProviderUnavailableError(str(exc)) from exc

        payment = Payment(
            order_id=order.id,
            user_id=current_user.id,
            provider=payload.provider.value,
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
            payload.provider.value,
        )
        log_audit(
            "payment.link_created",
            current_user.id,
            order_id=order.id,
            payment_id=db_payment.id,
            provider=payload.provider.value,
        )

        return PaymentLinkResponse(
            order_id=order.id,
            provider=payload.provider,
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
            payload: Pedido, provedor e identificador consultados.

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
        provider = self._provider_for(payload.provider)
        payment = await self.payment_repository.get_by_order_and_provider(
            order.id, payload.provider.value
        )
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
                provider=payload.provider.value,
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
                provider=payload.provider.value,
            )
            return PaymentVerifyResponse(
                order_id=order.id,
                payment_status=PaymentStatus.PAID.value,
                order_status=order.status,
                provider=payload.provider,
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
                provider=payload.provider.value,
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
                    provider=payload.provider.value,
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
                provider=payload.provider.value,
                reason="payment_order_mismatch",
            )
            logger.warning(
                "payment id mismatch: expected %s got %s (order %s)",
                payment.provider_payment_link_id,
                provider_payment["payment_id"],
                order.id,
            )
            raise InvalidOperationError("payment does not belong to this order")

        # Valor do pagamento (centavos) deve corresponder ao cobrado pelo
        # servidor; divergentes indicam manipulação ou cobrança errada.
        if int(provider_payment["amount_cents"]) != int(payment.amount_cents):
            log_audit(
                "payment.verification_rejected",
                current_user.id,
                order_id=order.id,
                payment_id=payment.id,
                provider=payload.provider.value,
                reason="amount_mismatch",
            )
            logger.warning(
                "payment amount mismatch: expected %s got %s (order %s)",
                payment.amount_cents,
                provider_payment["amount_cents"],
                order.id,
            )
            raise InvalidOperationError("payment amount does not match order amount")
        if not provider_payment["is_paid"]:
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
                provider=payload.provider.value,
                reason="payment_not_completed",
            )
            raise InvalidOperationError("payment not completed")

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
            provider=payload.provider.value,
        )

        return PaymentVerifyResponse(
            order_id=order.id,
            payment_status=PaymentStatus.PAID.value,
            order_status=order.status,
            provider=payload.provider,
            payment_id=payment.provider_payment_id or "",
        )


class PaymentWebhookService(PaymentService):
    """Processa eventos de webhook já validados por assinatura."""

    async def handle_webhook(
        self,
        provider: PaymentProviderEnum,
        event: dict[str, Any],
    ) -> dict[str, str]:
        """Processa evento de webhook já validado por assinatura.

        Args:
            provider: Provedor que enviou o evento.
            event: Conteúdo do webhook já validado.

        Returns:
            Resultado do processamento, como ``processed`` ou ``ignored``.
        """
        if provider is PaymentProviderEnum.STRIPE:
            obj = event.get("data", {}).get("object", {})
            link_id = str(obj.get("id") or "")
            event_type = str(event.get("type") or "")
            # Eventos de sucesso do Stripe Checkout.
            paid = (
                event_type == "checkout.session.completed"
                and obj.get("payment_status") == "paid"
            )
            amount_cents = obj.get("amount_total")
            currency = str(obj.get("currency") or "").upper()
            raw_payment_id = obj.get("payment_intent")
        else:  # RAZORPAY
            entities = (
                event.get("payload", {}).get("payment_link", {}).get("entity", {})
            )
            link_id = str(entities.get("id") or "")
            event_type = str(event.get("event") or "")
            paid = event_type == "payment_link.paid"
            amount_cents = entities.get("amount")
            currency = str(entities.get("currency") or "").upper()
            raw_payment_id = entities.get("id")

        if not link_id:
            # Evento sem referência ao link: nada a processar com segurança.
            logger.warning(
                "payment_webhook_ignored provider=%s reason=missing_payment_reference",
                provider.value,
            )
            log_audit(
                "payment.webhook_ignored",
                f"provider:{provider.value}",
                provider=provider.value,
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
                f"provider:{provider.value}",
                provider=provider.value,
                reason="unknown_payment",
            )
            return {"status": "ignored"}

        if payment.status == PaymentStatus.PAID.value:
            logger.info(
                "payment_webhook_duplicate provider=%s order_id=%s payment_id=%s",
                provider.value,
                payment.order_id,
                payment.id,
            )
            log_audit(
                "payment.webhook_duplicate",
                f"provider:{provider.value}",
                order_id=payment.order_id,
                payment_id=payment.id,
                provider=provider.value,
            )
            return {"status": "already_processed"}

        if not paid:
            # Outros eventos (expirados, cancelados, criados) são apenas
            # reconhecidos, sem mudar o estado para pago.
            logger.info(
                "payment_webhook_ignored provider=%s order_id=%s payment_id=%s",
                provider.value,
                payment.order_id,
                payment.id,
            )
            log_audit(
                "payment.webhook_ignored",
                f"provider:{provider.value}",
                order_id=payment.order_id,
                payment_id=payment.id,
                provider=provider.value,
                reason="payment_not_paid",
            )
            return {"status": "ignored"}

        # Defesa em profundidade: mesmo com assinatura válida o valor do
        # evento precisa bater com o valor registrado no servidor.
        if amount_cents is not None and int(amount_cents) != int(payment.amount_cents):
            log_audit(
                "payment.webhook_rejected",
                f"provider:{provider.value}",
                order_id=payment.order_id,
                payment_id=payment.id,
                provider=provider.value,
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
                f"provider:{provider.value}",
                order_id=payment.order_id,
                payment_id=payment.id,
                provider=provider.value,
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
            provider.value,
            payment.order_id,
            payment.id,
        )
        log_audit(
            "payment.webhook_processed",
            f"provider:{provider.value}",
            order_id=payment.order_id,
            payment_id=payment.id,
            provider=provider.value,
        )

        return {"status": "processed"}
