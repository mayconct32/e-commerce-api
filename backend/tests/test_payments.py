import asyncio
import json

from sqlalchemy import select
from sqlalchemy.ext.asyncio import async_sessionmaker

from app.enums import PaymentStatus
from app.models.payment import Payment


def _create_order(client, user, product, quantity=1):
    response = client.post(
        "/api/v1/orders",
        json={"items": [{"product_id": product["id"], "quantity": quantity}]},
        headers=user["headers"],
    )
    assert response.status_code == 201
    return response.json()


def _create_link(client, order, user):
    response = client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order["id"]},
        headers=user["headers"],
    )
    assert response.status_code == 200, response.text
    return response.json()


def _session_event(event_type, link_id, amount_total=1000, currency="brl", **fields):
    obj = {
        "id": link_id,
        "amount_total": amount_total,
        "currency": currency,
    }
    obj.update(fields)
    return {"type": event_type, "data": {"object": obj}}


def _post_webhook(client, event):
    return client.post(
        "/api/v1/payments/webhooks/stripe",
        content=json.dumps(event),
        headers={"stripe-signature": "valid-signature"},
    )


async def _get_payment(db_engine, link_id) -> Payment | None:
    TestingSession = async_sessionmaker(
        bind=db_engine,
        expire_on_commit=False,
    )
    async with TestingSession() as session:
        statement = select(Payment).where(
            Payment.provider_payment_link_id == link_id
        )
        return (await session.scalars(statement)).first()


async def _payment_status(db_engine, link_id) -> str:
    payment = await _get_payment(db_engine, link_id)
    assert payment is not None
    return payment.status


async def _insert_pending_payment(
    db_engine,
    order_id,
    user_id,
    link_id,
    provider="stripe",
) -> None:
    TestingSession = async_sessionmaker(
        bind=db_engine,
        expire_on_commit=False,
    )
    async with TestingSession() as session:
        session.add(
            Payment(
                order_id=order_id,
                user_id=user_id,
                provider=provider,
                amount_cents=1000,
                currency="BRL",
                status=PaymentStatus.PENDING.value,
                payment_link_uri=f"https://pay.example/{link_id}",
                provider_payment_link_id=link_id,
            )
        )
        await session.commit()


def test_create_payment_link(client, user, product, fake_provider):
    order = _create_order(client, user, product, quantity=2)
    response = client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order["id"]},
        headers=user["headers"],
    )
    assert response.status_code == 200
    body = response.json()
    assert "provider" not in body
    assert body["amount"] == 20.0
    assert body["currency"] == "BRL"
    assert body["payment_link"].startswith("https://pay.example/")
    assert fake_provider.create_calls == 1


def test_create_payment_link_is_idempotent(client, user, product, fake_provider):
    order = _create_order(client, user, product)
    payload = {"order_id": order["id"]}
    first = client.post("/api/v1/payments/create-link", json=payload, headers=user["headers"]).json()
    second = client.post("/api/v1/payments/create-link", json=payload, headers=user["headers"]).json()
    # Segunda chamada reutiliza o link pendente: gateway é acionado uma
    # única vez (evita cobranças duplicadas).
    assert first["provider_payment_link_id"] == second["provider_payment_link_id"]
    assert fake_provider.create_calls == 1


def test_create_link_rejects_provider_field(client, user, product):
    """O cliente não escolhe mais provedor: campo extra é rejeitado."""
    order = _create_order(client, user, product)
    response = client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order["id"], "provider": "razorpay"},
        headers=user["headers"],
    )
    assert response.status_code == 422


def test_create_payment_link_for_other_user_order(client, user, another_user, product):
    order = _create_order(client, user, product)
    response = client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order["id"]},
        headers=another_user["headers"],
    )
    assert response.status_code == 403


def _pay_order(client, user, product):
    order = _create_order(client, user, product)
    link = client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order["id"]},
        headers=user["headers"],
    ).json()
    link_id = link["provider_payment_link_id"]
    event = {
        "type": "checkout.session.completed",
        "data": {
            "object": {
                "id": link_id,
                "amount_total": 1000,
                "currency": "brl",
                "payment_status": "paid",
            }
        },
    }
    response = client.post(
        "/api/v1/payments/webhooks/stripe",
        content=json.dumps(event),
        headers={"stripe-signature": "valid-signature"},
    )
    assert response.status_code == 200
    assert response.json()["status"] == "processed"
    return order, link_id


def test_webhook_marks_order_paid(client, user, product):
    order, _ = _pay_order(client, user, product)
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PAID"
    assert fetched["status"] == "CONFIRMED"


def test_webhook_invalidates_order_cache(client, user, product, fake_cache):
    order = _create_order(client, user, product)
    item_key = f"orders:item:{order['id']}"
    list_key = f"orders:list:{user['id']}:0:50"

    detail = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"])
    assert detail.status_code == 200
    listing = client.get("/api/v1/orders", headers=user["headers"])
    assert listing.status_code == 200
    assert item_key in fake_cache.data
    assert list_key in fake_cache.data

    link = _create_link(client, order, user)
    event = _session_event(
        "checkout.session.completed",
        link["provider_payment_link_id"],
        payment_status="paid",
    )
    response = _post_webhook(client, event)
    assert response.status_code == 200
    assert response.json()["status"] == "processed"
    assert item_key not in fake_cache.data
    assert list_key not in fake_cache.data

    refreshed = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"])
    assert refreshed.status_code == 200
    assert refreshed.json()["payment_status"] == "PAID"
    assert refreshed.json()["status"] == "CONFIRMED"


def test_webhook_is_idempotent_on_repeated_events(client, user, product):
    order, link_id = _pay_order(client, user, product)
    event = {
        "type": "checkout.session.completed",
        "data": {
            "object": {
                "id": link_id,
                "amount_total": 1000,
                "currency": "brl",
                "payment_status": "paid",
            }
        },
    }
    response = client.post(
        "/api/v1/payments/webhooks/stripe",
        content=json.dumps(event),
        headers={"stripe-signature": "valid-signature"},
    )
    # Evento repetido (replay) não deve alterar o estado novamente.
    assert response.json()["status"] == "already_processed"
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PAID"


def test_webhook_rejects_invalid_signature(client, user, product):
    order = _create_order(client, user, product)
    client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order["id"]},
        headers=user["headers"],
    )
    event = {
        "type": "checkout.session.completed",
        "data": {"object": {"id": "link-1", "amount_total": 1000, "payment_status": "paid"}},
    }
    response = client.post(
        "/api/v1/payments/webhooks/stripe",
        content=json.dumps(event),
        headers={"stripe-signature": "forged-signature"},
    )
    assert response.status_code == 403


def test_webhook_amount_mismatch_does_not_pay(client, user, product):
    order = _create_order(client, user, product)
    link = client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order["id"]},
        headers=user["headers"],
    ).json()
    event = {
        "type": "checkout.session.completed",
        "data": {
            "object": {
                "id": link["provider_payment_link_id"],
                "amount_total": 1,  # divergente do valor registrado
                "currency": "brl",
                "payment_status": "paid",
            }
        },
    }
    response = client.post(
        "/api/v1/payments/webhooks/stripe",
        content=json.dumps(event),
        headers={"stripe-signature": "valid-signature"},
    )
    assert response.json()["status"] == "amount_mismatch"
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PENDING"


def test_webhook_unknown_payment_is_acknowledged(client):
    """Evento de link desconhecido recebe 200 para o gateway não reenviar."""
    event = {
        "type": "checkout.session.completed",
        "data": {
            "object": {
                "id": "cs_unknown",
                "amount_total": 1000,
                "currency": "brl",
                "payment_status": "paid",
            }
        },
    }
    response = client.post(
        "/api/v1/payments/webhooks/stripe",
        content=json.dumps(event),
        headers={"stripe-signature": "valid-signature"},
    )
    assert response.status_code == 200
    assert response.json()["status"] == "ignored"


def test_removed_provider_webhook_is_not_exposed(client):
    """A rota de webhook do Razorpay deixou de existir."""
    response = client.post(
        "/api/v1/payments/webhooks/razorpay",
        content="{}",
        headers={"x-razorpay-signature": "valid-signature"},
    )
    assert response.status_code in {404, 405}


def test_verify_payment_confirms_and_is_idempotent(client, user, product, fake_provider):
    order, link_id = _pay_order(client, user, product)
    fake_provider.set_paid(link_id)
    payload = {
        "order_id": order["id"],
        "payment_id": link_id,
    }
    response = client.post("/api/v1/payments/verify", json=payload, headers=user["headers"])
    assert response.status_code == 200
    body = response.json()
    assert "provider" not in body
    assert body["payment_status"] == "PAID"
    assert body["order_status"] == "CONFIRMED"

    # Segunda verificação não consulta o gateway novamente (idempotência).
    fetches_before = fake_provider.fetch_calls
    second = client.post("/api/v1/payments/verify", json=payload, headers=user["headers"])
    assert second.status_code == 200
    assert fake_provider.fetch_calls == fetches_before


def test_second_payment_is_persisted_after_order_is_already_paid(
    client, user, product, fake_provider, db_engine
):
    order, _ = _pay_order(client, user, product)
    link_id = "stripe-link-2"
    asyncio.run(
        _insert_pending_payment(
            db_engine,
            order["id"],
            user["id"],
            link_id,
        )
    )
    fake_provider.details[link_id] = {
        "amount_cents": 1000,
        "currency": "BRL",
        "is_paid": True,
    }
    payload = {
        "order_id": order["id"],
        "payment_id": link_id,
    }

    response = client.post(
        "/api/v1/payments/verify",
        json=payload,
        headers=user["headers"],
    )
    assert response.status_code == 200
    fetches_before_repeat = fake_provider.fetch_calls

    repeated = client.post(
        "/api/v1/payments/verify",
        json=payload,
        headers=user["headers"],
    )
    assert repeated.status_code == 200
    assert fake_provider.fetch_calls == fetches_before_repeat


def test_verify_payment_gateway_fetch(client, user, product, fake_provider):
    """Verificação via endpoint quando o webhook não chegou ainda."""
    order = _create_order(client, user, product)
    link = client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order["id"]},
        headers=user["headers"],
    ).json()
    fake_provider.set_paid(link["provider_payment_link_id"])
    response = client.post(
        "/api/v1/payments/verify",
        json={
            "order_id": order["id"],
            "payment_id": link["provider_payment_link_id"],
        },
        headers=user["headers"],
    )
    assert response.status_code == 200
    assert response.json()["payment_status"] == "PAID"
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["status"] == "CONFIRMED"


def test_verify_rejects_payment_from_another_order(client, user, product, fake_provider):
    """Sessão paga de outro pedido não confirma este, mesmo com valor igual."""
    order_a = _create_order(client, user, product)
    client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order_a["id"]},
        headers=user["headers"],
    )
    order_b = _create_order(client, user, product)
    link_b = client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order_b["id"]},
        headers=user["headers"],
    ).json()
    fake_provider.set_paid(link_b["provider_payment_link_id"])

    response = client.post(
        "/api/v1/payments/verify",
        json={
            "order_id": order_a["id"],
            "payment_id": link_b["provider_payment_link_id"],
        },
        headers=user["headers"],
    )
    assert response.status_code == 400

    fetched = client.get(f"/api/v1/orders/{order_a['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PENDING"


def test_verify_rejects_payment_from_another_user(
    client, user, another_user, product, fake_provider
):
    """Sessão paga de outro usuário é tentativa não autorizada: 403."""
    order = _create_order(client, user, product)
    client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order["id"]},
        headers=user["headers"],
    )
    other_order = _create_order(client, another_user, product)
    other_link = client.post(
        "/api/v1/payments/create-link",
        json={"order_id": other_order["id"]},
        headers=another_user["headers"],
    ).json()
    fake_provider.set_paid(other_link["provider_payment_link_id"])

    response = client.post(
        "/api/v1/payments/verify",
        json={
            "order_id": order["id"],
            "payment_id": other_link["provider_payment_link_id"],
        },
        headers=user["headers"],
    )
    assert response.status_code == 403

    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PENDING"


def test_create_link_after_order_paid_rejected(client, user, product, fake_provider):
    order, _ = _pay_order(client, user, product)
    response = client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order["id"]},
        headers=user["headers"],
    )
    # Pedido pago não abre nova tentativa de pagamento (evita dupla
    # cobrança do mesmo pedido).
    assert response.status_code == 400


def test_verify_unknown_payment_404(client, user, product):
    order = _create_order(client, user, product)
    response = client.post(
        "/api/v1/payments/verify",
        json={"order_id": order["id"], "payment_id": "cs_missing"},
        headers=user["headers"],
    )
    assert response.status_code == 404


def test_create_link_replaces_expired_link(
    client, user, product, fake_provider, db_engine
):
    order = _create_order(client, user, product)
    first = _create_link(client, order, user)
    fake_provider.expire(first["provider_payment_link_id"])

    second = _create_link(client, order, user)

    assert second["provider_payment_link_id"] != first["provider_payment_link_id"]
    assert fake_provider.create_calls == 2
    assert (
        asyncio.run(_payment_status(db_engine, first["provider_payment_link_id"]))
        == PaymentStatus.FAILED.value
    )
    assert (
        asyncio.run(_payment_status(db_engine, second["provider_payment_link_id"]))
        == PaymentStatus.PENDING.value
    )
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PENDING"
    assert fetched["status"] == "PENDING"


def test_create_link_replaces_cancelled_link(
    client, user, product, fake_provider, db_engine
):
    order = _create_order(client, user, product)
    first = _create_link(client, order, user)
    fake_provider.cancel(first["provider_payment_link_id"])

    second = _create_link(client, order, user)

    assert second["provider_payment_link_id"] != first["provider_payment_link_id"]
    assert fake_provider.create_calls == 2
    assert (
        asyncio.run(_payment_status(db_engine, first["provider_payment_link_id"]))
        == PaymentStatus.FAILED.value
    )


def test_create_link_marks_order_paid_if_gateway_already_paid(
    client, user, product, fake_provider, db_engine
):
    order = _create_order(client, user, product)
    first = _create_link(client, order, user)
    link_id = first["provider_payment_link_id"]
    fake_provider.set_paid(link_id)

    response = client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order["id"]},
        headers=user["headers"],
    )

    assert response.status_code == 400
    assert response.json() == {"detail": "order is already paid"}
    assert fake_provider.create_calls == 1
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PAID"
    assert fetched["status"] == "CONFIRMED"
    payment = asyncio.run(_get_payment(db_engine, link_id))
    assert payment.status == PaymentStatus.PAID.value
    assert payment.provider_payment_id == f"raw-{link_id}"


def test_create_link_does_not_replace_when_gateway_unavailable(
    client, user, product, fake_provider, db_engine
):
    order = _create_order(client, user, product)
    first = _create_link(client, order, user)
    fake_provider.fail_fetch = True

    response = client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order["id"]},
        headers=user["headers"],
    )

    assert response.status_code == 502
    assert fake_provider.create_calls == 1
    assert (
        asyncio.run(_payment_status(db_engine, first["provider_payment_link_id"]))
        == PaymentStatus.PENDING.value
    )


def test_create_link_rejects_processing_payment(
    client, user, product, fake_provider, db_engine
):
    order = _create_order(client, user, product)
    first = _create_link(client, order, user)
    link_id = first["provider_payment_link_id"]
    fake_provider.set_processing(link_id)

    response = client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order["id"]},
        headers=user["headers"],
    )

    assert response.status_code == 400
    assert response.json() == {"detail": "payment is being processed"}
    assert fake_provider.create_calls == 1
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.PENDING.value


def test_verify_marks_expired_link_failed_and_allows_replacement(
    client, user, product, fake_provider, db_engine
):
    order = _create_order(client, user, product)
    first = _create_link(client, order, user)
    link_id = first["provider_payment_link_id"]
    fake_provider.expire(link_id)

    response = client.post(
        "/api/v1/payments/verify",
        json={"order_id": order["id"], "payment_id": link_id},
        headers=user["headers"],
    )

    assert response.status_code == 400
    assert response.json() == {"detail": "payment link expired or cancelled"}
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.FAILED.value
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PENDING"
    assert fetched["status"] == "PENDING"

    replacement = _create_link(client, order, user)
    assert replacement["provider_payment_link_id"] != link_id
    assert fake_provider.create_calls == 2


def test_verify_marks_cancelled_link_failed(
    client, user, product, fake_provider, db_engine
):
    order = _create_order(client, user, product)
    first = _create_link(client, order, user)
    link_id = first["provider_payment_link_id"]
    fake_provider.cancel(link_id)

    response = client.post(
        "/api/v1/payments/verify",
        json={"order_id": order["id"], "payment_id": link_id},
        headers=user["headers"],
    )

    assert response.status_code == 400
    assert response.json() == {"detail": "payment link expired or cancelled"}
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.FAILED.value


def test_verify_open_link_reports_payment_not_completed(
    client, user, product, fake_provider, db_engine
):
    order = _create_order(client, user, product)
    link = _create_link(client, order, user)
    link_id = link["provider_payment_link_id"]

    response = client.post(
        "/api/v1/payments/verify",
        json={"order_id": order["id"], "payment_id": link_id},
        headers=user["headers"],
    )

    assert response.status_code == 400
    assert response.json() == {"detail": "payment not completed"}
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.PENDING.value


def test_verify_processing_payment_rejected(
    client, user, product, fake_provider, db_engine
):
    order = _create_order(client, user, product)
    link = _create_link(client, order, user)
    link_id = link["provider_payment_link_id"]
    fake_provider.set_processing(link_id)

    response = client.post(
        "/api/v1/payments/verify",
        json={"order_id": order["id"], "payment_id": link_id},
        headers=user["headers"],
    )

    assert response.status_code == 400
    assert response.json() == {"detail": "payment is being processed"}
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.PENDING.value


def test_async_payment_succeeded_webhook_confirms_order(
    client, user, product, fake_provider, db_engine
):
    order = _create_order(client, user, product)
    link = _create_link(client, order, user)
    link_id = link["provider_payment_link_id"]

    # Checkout concluído, mas pagamento assíncrono ainda não capturado:
    # não confirma nem falha o pagamento.
    completed = _session_event(
        "checkout.session.completed",
        link_id,
        status="complete",
        payment_status="unpaid",
    )
    first = _post_webhook(client, completed)
    assert first.status_code == 200
    assert first.json() == {"status": "ignored"}
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.PENDING.value

    succeeded = _session_event(
        "checkout.session.async_payment_succeeded",
        link_id,
        status="complete",
        payment_status="paid",
        payment_intent="pi_async",
    )
    response = _post_webhook(client, succeeded)
    assert response.status_code == 200
    assert response.json() == {"status": "processed"}

    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PAID"
    assert fetched["status"] == "CONFIRMED"
    payment = asyncio.run(_get_payment(db_engine, link_id))
    assert payment.status == PaymentStatus.PAID.value
    assert payment.provider_payment_id == "pi_async"

    # /verify depois do webhook é idempotente e não consulta o gateway.
    fetches_before = fake_provider.fetch_calls
    verify = client.post(
        "/api/v1/payments/verify",
        json={"order_id": order["id"], "payment_id": link_id},
        headers=user["headers"],
    )
    assert verify.status_code == 200
    assert verify.json()["payment_status"] == "PAID"
    assert verify.json()["order_status"] == "CONFIRMED"
    assert fake_provider.fetch_calls == fetches_before


def test_async_payment_failed_webhook_marks_failed_and_allows_retry(
    client, user, product, fake_provider, db_engine
):
    order = _create_order(client, user, product)
    link = _create_link(client, order, user)
    link_id = link["provider_payment_link_id"]

    failed = _session_event(
        "checkout.session.async_payment_failed",
        link_id,
        status="complete",
        payment_status="unpaid",
    )
    response = _post_webhook(client, failed)
    assert response.status_code == 200
    assert response.json() == {"status": "processed"}
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.FAILED.value
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PENDING"

    duplicate = _post_webhook(client, failed)
    assert duplicate.status_code == 200
    assert duplicate.json() == {"status": "already_processed"}

    replacement = _create_link(client, order, user)
    assert replacement["provider_payment_link_id"] != link_id
    assert fake_provider.create_calls == 2


def test_paid_webhook_after_expired_link_marks_order_paid(
    client, user, product, db_engine
):
    order = _create_order(client, user, product)
    link = _create_link(client, order, user)
    link_id = link["provider_payment_link_id"]

    expired = _session_event(
        "checkout.session.expired",
        link_id,
        status="expired",
        payment_status="unpaid",
    )
    assert _post_webhook(client, expired).json() == {"status": "processed"}
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.FAILED.value

    paid = _session_event(
        "checkout.session.completed",
        link_id,
        status="complete",
        payment_status="paid",
    )
    response = _post_webhook(client, paid)
    assert response.status_code == 200
    assert response.json() == {"status": "processed"}
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.PAID.value
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PAID"
    assert fetched["status"] == "CONFIRMED"


def test_async_payment_succeeded_after_failed_still_confirms_order(
    client, user, product, db_engine
):
    order = _create_order(client, user, product)
    link = _create_link(client, order, user)
    link_id = link["provider_payment_link_id"]

    failed = _session_event(
        "checkout.session.async_payment_failed",
        link_id,
        status="complete",
        payment_status="unpaid",
    )
    assert _post_webhook(client, failed).json() == {"status": "processed"}

    succeeded = _session_event(
        "checkout.session.async_payment_succeeded",
        link_id,
        status="complete",
        payment_status="paid",
    )
    response = _post_webhook(client, succeeded)
    assert response.status_code == 200
    assert response.json() == {"status": "processed"}
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.PAID.value
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PAID"
    assert fetched["status"] == "CONFIRMED"


def test_expired_webhook_after_paid_does_not_downgrade(
    client, user, product, db_engine
):
    order, link_id = _pay_order(client, user, product)
    expired = _session_event(
        "checkout.session.expired",
        link_id,
        status="expired",
        payment_status="unpaid",
    )

    response = _post_webhook(client, expired)

    assert response.status_code == 200
    assert response.json() == {"status": "already_processed"}
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.PAID.value
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PAID"
    assert fetched["status"] == "CONFIRMED"


def test_expired_webhook_marks_payment_failed_and_allows_replacement(
    client, user, product, fake_provider, db_engine
):
    order = _create_order(client, user, product)
    link = _create_link(client, order, user)
    link_id = link["provider_payment_link_id"]

    expired = _session_event(
        "checkout.session.expired",
        link_id,
        status="expired",
        payment_status="unpaid",
    )
    response = _post_webhook(client, expired)
    assert response.status_code == 200
    assert response.json() == {"status": "processed"}
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.FAILED.value

    duplicate = _post_webhook(client, expired)
    assert duplicate.status_code == 200
    assert duplicate.json() == {"status": "already_processed"}

    replacement = _create_link(client, order, user)
    assert replacement["provider_payment_link_id"] != link_id
    assert fake_provider.create_calls == 2


def test_webhook_currency_mismatch_does_not_pay(
    client, user, product, db_engine
):
    order = _create_order(client, user, product)
    link = _create_link(client, order, user)
    link_id = link["provider_payment_link_id"]
    event = _session_event(
        "checkout.session.completed",
        link_id,
        currency="usd",
        payment_status="paid",
    )

    response = _post_webhook(client, event)

    assert response.status_code == 200
    assert response.json() == {"status": "currency_mismatch"}
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.PENDING.value
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PENDING"


def test_webhook_rejects_session_from_another_order_metadata(
    client, user, product, db_engine
):
    order = _create_order(client, user, product)
    link = _create_link(client, order, user)
    link_id = link["provider_payment_link_id"]
    event = _session_event(
        "checkout.session.completed",
        link_id,
        payment_status="paid",
        metadata={"order_id": str(order["id"] + 1)},
    )

    response = _post_webhook(client, event)

    assert response.status_code == 200
    assert response.json() == {"status": "order_mismatch"}
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.PENDING.value
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PENDING"


def test_verify_amount_mismatch_does_not_pay(
    client, user, product, fake_provider, db_engine
):
    order = _create_order(client, user, product)
    link = _create_link(client, order, user)
    link_id = link["provider_payment_link_id"]
    fake_provider.set_paid(link_id, amount_cents=1)

    response = client.post(
        "/api/v1/payments/verify",
        json={"order_id": order["id"], "payment_id": link_id},
        headers=user["headers"],
    )

    assert response.status_code == 400
    assert response.json() == {"detail": "payment amount does not match order amount"}
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.PENDING.value
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PENDING"


def test_verify_currency_mismatch_does_not_pay(
    client, user, product, fake_provider, db_engine
):
    order = _create_order(client, user, product)
    link = _create_link(client, order, user)
    link_id = link["provider_payment_link_id"]
    fake_provider.set_paid(link_id, currency="USD")

    response = client.post(
        "/api/v1/payments/verify",
        json={"order_id": order["id"], "payment_id": link_id},
        headers=user["headers"],
    )

    assert response.status_code == 400
    assert response.json() == {"detail": "payment currency does not match order currency"}
    assert asyncio.run(_payment_status(db_engine, link_id)) == PaymentStatus.PENDING.value
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PENDING"


def test_webhook_after_verification_is_duplicate(
    client, user, product, fake_provider
):
    order = _create_order(client, user, product)
    link = _create_link(client, order, user)
    link_id = link["provider_payment_link_id"]
    fake_provider.set_paid(link_id)
    verify = client.post(
        "/api/v1/payments/verify",
        json={"order_id": order["id"], "payment_id": link_id},
        headers=user["headers"],
    )
    assert verify.status_code == 200
    assert verify.json()["payment_status"] == "PAID"

    event = _session_event(
        "checkout.session.completed",
        link_id,
        payment_status="paid",
    )
    response = _post_webhook(client, event)
    assert response.status_code == 200
    assert response.json() == {"status": "already_processed"}
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PAID"
    assert fetched["status"] == "CONFIRMED"


def test_create_link_ignores_legacy_provider_pending_payment(
    client, user, product, fake_provider, db_engine
):
    order = _create_order(client, user, product)
    asyncio.run(
        _insert_pending_payment(
            db_engine,
            order["id"],
            user["id"],
            "legacy-razorpay-link",
            provider="razorpay",
        )
    )

    response = client.post(
        "/api/v1/payments/create-link",
        json={"order_id": order["id"]},
        headers=user["headers"],
    )

    assert response.status_code == 200
    assert response.json()["provider_payment_link_id"] == "link-1"
    assert fake_provider.create_calls == 1
    assert (
        asyncio.run(_payment_status(db_engine, "legacy-razorpay-link"))
        == PaymentStatus.PENDING.value
    )


def test_expired_session_of_another_attempt_does_not_cancel_paid_order(
    client, user, product, db_engine
):
    order, paid_link_id = _pay_order(client, user, product)
    asyncio.run(
        _insert_pending_payment(
            db_engine,
            order["id"],
            user["id"],
            "link-extra",
        )
    )
    expired = _session_event(
        "checkout.session.expired",
        "link-extra",
        status="expired",
        payment_status="unpaid",
    )

    response = _post_webhook(client, expired)

    assert response.status_code == 200
    assert response.json() == {"status": "processed"}
    assert asyncio.run(_payment_status(db_engine, "link-extra")) == PaymentStatus.FAILED.value
    assert asyncio.run(_payment_status(db_engine, paid_link_id)) == PaymentStatus.PAID.value
    fetched = client.get(f"/api/v1/orders/{order['id']}", headers=user["headers"]).json()
    assert fetched["payment_status"] == "PAID"
    assert fetched["status"] == "CONFIRMED"
