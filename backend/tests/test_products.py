def test_create_product_requires_admin(client, user):
    response = client.post(
        "/api/v1/products",
        json={"name": "Mouse", "price": 5.0},
        headers=user["headers"],
    )
    # Operação administrativa: usuário comum não pode criar produto.
    assert response.status_code == 403


def test_create_product_requires_auth(client):
    response = client.post(
        "/api/v1/products",
        json={"name": "Mouse", "price": 5.0},
    )
    assert response.status_code == 401


def test_create_product_as_admin(client, admin):
    response = client.post(
        "/api/v1/products",
        json={"name": "Mouse", "description": "USB", "price": 29.9},
        headers=admin["headers"],
    )
    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "Mouse"
    # Conversão reais -> centavos deve ser exata (2990).
    assert body["price"] == 29.9
    assert body["is_active"] is True


def test_create_product_invalid_price(client, admin):
    response = client.post(
        "/api/v1/products",
        json={"name": "Grátis", "price": 0},
        headers=admin["headers"],
    )
    assert response.status_code == 422


def test_list_products_public_and_paginated(client, admin, product):
    client.post(
        "/api/v1/products", json={"name": "Monitor", "price": 500.0}, headers=admin["headers"]
    )
    response = client.get("/api/v1/products?limit=1")
    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.headers["X-Total-Count"] == "2"


def test_get_product(client, product):
    response = client.get(f"/api/v1/products/{product['id']}")
    assert response.status_code == 200
    assert response.json()["id"] == product["id"]


def test_product_route_rate_limit(client, rate_limit):
    for _ in range(6):
        response = client.get("/api/v1/products")
        assert response.status_code == 200

    response = client.get("/api/v1/products")
    assert response.status_code == 429


def test_get_missing_product_404(client):
    assert client.get("/api/v1/products/9999").status_code == 404


def test_update_product_as_admin(client, admin, product):
    response = client.patch(
        f"/api/v1/products/{product['id']}",
        json={"price": 15.5, "name": "Teclado mech"},
        headers=admin["headers"],
    )
    assert response.status_code == 200
    body = response.json()
    assert body["price"] == 15.5
    assert body["name"] == "Teclado mech"


def test_update_product_forbidden_for_user(client, user, product):
    response = client.patch(
        f"/api/v1/products/{product['id']}",
        json={"price": 1.0},
        headers=user["headers"],
    )
    assert response.status_code == 403


def test_delete_product_is_logical(client, admin, product):
    response = client.delete(
        f"/api/v1/products/{product['id']}", headers=admin["headers"]
    )
    assert response.status_code == 200
    assert response.json()["is_active"] is False
    # Produto desativado sai da listagem pública...
    listing = client.get("/api/v1/products").json()
    assert all(p["id"] != product["id"] for p in listing)
    # ...mas continua acessível por id (histórico de pedidos).
    assert client.get(f"/api/v1/products/{product['id']}").status_code == 200


def test_get_product_uses_cache(client, fake_cache, product):
    key = f"products:item:{product['id']}"

    first = client.get(f"/api/v1/products/{product['id']}")
    assert first.status_code == 200
    assert key in fake_cache.data

    fake_cache.data[key]["name"] = "Cached"
    second = client.get(f"/api/v1/products/{product['id']}")
    assert second.status_code == 200
    assert second.json()["name"] == "Cached"


def test_update_product_invalidates_cache(client, admin, fake_cache, product):
    item_key = f"products:item:{product['id']}"
    list_key = "products:list:0:50"

    assert client.get(f"/api/v1/products/{product['id']}").status_code == 200
    assert client.get("/api/v1/products").status_code == 200
    assert item_key in fake_cache.data
    assert list_key in fake_cache.data

    response = client.patch(
        f"/api/v1/products/{product['id']}",
        json={"name": "Atualizado"},
        headers=admin["headers"],
    )
    assert response.status_code == 200
    assert item_key not in fake_cache.data
    assert list_key not in fake_cache.data

    refreshed = client.get(f"/api/v1/products/{product['id']}")
    assert refreshed.status_code == 200
    assert refreshed.json()["name"] == "Atualizado"


def test_list_products_caches_page_and_create_invalidates(
    client, admin, fake_cache, product
):
    list_key = "products:list:0:50"

    response = client.get("/api/v1/products")
    assert response.status_code == 200
    assert list_key in fake_cache.data
    assert fake_cache.data[list_key]["total"] == 1

    created = client.post(
        "/api/v1/products",
        json={"name": "Monitor", "price": 500.0},
        headers=admin["headers"],
    )
    assert created.status_code == 201
    assert list_key not in fake_cache.data
