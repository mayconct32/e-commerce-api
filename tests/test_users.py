from sqlalchemy.exc import IntegrityError


def test_register_user(client):
    response = client.post(
        "/api/v1/users",
        json={
            "full_name": "Ana Lima",
            "email": "ana@example.com",
            "password": "s3cret-p4ss",
        },
    )
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "ana@example.com"
    # Hash da senha e role não vazam na resposta.
    assert "password" not in body
    assert "hashed_password" not in body
    assert body["role"] == "user"


def test_register_duplicate_email_conflict(client, user):
    response = client.post(
        "/api/v1/users",
        json={
            "full_name": "Maria Clone",
            "email": "maria@example.com",
            "password": "s3cret-p4ss",
        },
    )
    assert response.status_code == 409


def test_register_invalid_email(client):
    response = client.post(
        "/api/v1/users",
        json={
            "full_name": "X",
            "email": "not-an-email",
            "password": "s3cret-p4ss",
        },
    )
    assert response.status_code == 422


def test_register_short_password(client):
    response = client.post(
        "/api/v1/users",
        json={
            "full_name": "Curta",
            "email": "curta@example.com",
            "password": "1234567",
        },
    )
    assert response.status_code == 422


def test_login_success(client, user):
    response = client.post(
        "/api/v1/users/auth/token",
        data={"username": "maria@example.com", "password": "s3cret-p4ss"},
    )
    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"
    assert response.json()["access_token"]


def test_login_wrong_password(client, user):
    response = client.post(
        "/api/v1/users/auth/token",
        data={"username": "maria@example.com", "password": "wrongpass123"},
    )
    assert response.status_code == 401


def test_login_unknown_email(client):
    response = client.post(
        "/api/v1/users/auth/token",
        data={"username": "ghost@example.com", "password": "s3cret-p4ss"},
    )
    assert response.status_code == 401


def test_me_requires_token(client):
    response = client.get("/api/v1/users/me")
    assert response.status_code == 401


def test_refresh_token(client, user):
    response = client.post(
        "/api/v1/users/auth/refresh-token",
        headers=user["headers"]
    )
    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"
    assert response.json()["access_token"]


def test_refresh_token_authorization_error(client):
    response = client.post(
        "/api/v1/users/auth/refresh-token"
    )
    assert response.status_code == 401


def test_refresh_token_credentials_error(client, ghost_user):
    response = client.post(
        "/api/v1/users/auth/refresh-token",
        headers=ghost_user["headers"]
    )
    assert response.status_code == 401


def test_me_returns_current_user(client, user):
    response = client.get("/api/v1/users/me", headers=user["headers"])
    assert response.status_code == 200
    assert response.json()["email"] == "maria@example.com"


def test_me_rejects_token_for_deleted_user(client, ghost_user):
    response = client.get("/api/v1/users/me", headers=ghost_user["headers"])
    assert response.status_code == 401
    assert response.json() == {"detail": "invalid or expired token"}


def test_get_other_user_forbidden_for_common_user(client, user, another_user):
    response = client.get(
        f"/api/v1/users/{another_user['id']}", headers=user["headers"]
    )
    assert response.status_code == 403


def test_get_other_user_allowed_for_admin(client, admin, another_user):
    response = client.get(
        f"/api/v1/users/{another_user['id']}", headers=admin["headers"]
    )
    assert response.status_code == 200


def test_list_users_requires_admin(client, user):
    response = client.get("/api/v1/users", headers=user["headers"])
    assert response.status_code == 403


def test_list_users_as_admin(client, admin, user):
    response = client.get("/api/v1/users", headers=admin["headers"])
    assert response.status_code == 200
    emails = {u["email"] for u in response.json()}
    assert "maria@example.com" in emails


def test_update_own_name(client, user):
    response = client.patch(
        f"/api/v1/users/{user['id']}",
        json={"full_name": "Maria S. Silva"},
        headers=user["headers"],
    )
    assert response.status_code == 200
    assert response.json()["full_name"] == "Maria S. Silva"


def test_update_email_race_returns_conflict(client, user, monkeypatch):
    from app.repositories.users import UserRepository

    target_email = "raced@example.com"
    original_get_by_email = UserRepository.get_by_email
    lookup_count = 0

    async def get_by_email(self, email):
        nonlocal lookup_count
        if email == target_email:
            lookup_count += 1
            if lookup_count == 1:
                return None
            return object()
        return await original_get_by_email(self, email)

    async def conflicting_update(self, user):
        raise IntegrityError("update users", {}, Exception("duplicate email"))

    monkeypatch.setattr(UserRepository, "get_by_email", get_by_email)
    monkeypatch.setattr(UserRepository, "update", conflicting_update)

    response = client.patch(
        f"/api/v1/users/{user['id']}",
        json={"email": target_email},
        headers=user["headers"],
    )

    assert response.status_code == 409
    assert response.json() == {"detail": "email already registered"}


def test_update_other_user_forbidden(client, user, another_user):
    response = client.patch(
        f"/api/v1/users/{another_user['id']}",
        json={"full_name": "Hacked"},
        headers=user["headers"],
    )
    assert response.status_code == 403


def test_get_user_uses_cache(client, user, fake_cache):
    key = f"users:item:{user['id']}"

    first = client.get(f"/api/v1/users/{user['id']}", headers=user["headers"])
    assert first.status_code == 200
    assert key in fake_cache.data

    fake_cache.data[key]["full_name"] = "Cached"
    second = client.get(f"/api/v1/users/{user['id']}", headers=user["headers"])
    assert second.status_code == 200
    assert second.json()["full_name"] == "Cached"


def test_update_user_invalidates_cache(client, admin, another_user, fake_cache):
    item_key = f"users:item:{another_user['id']}"
    list_key = "users:list:0:50"

    assert (
        client.get(
            f"/api/v1/users/{another_user['id']}",
            headers=admin["headers"],
        ).status_code
        == 200
    )
    assert client.get("/api/v1/users", headers=admin["headers"]).status_code == 200
    assert item_key in fake_cache.data
    assert list_key in fake_cache.data

    response = client.patch(
        f"/api/v1/users/{another_user['id']}",
        json={"full_name": "José Atualizado"},
        headers=another_user["headers"],
    )
    assert response.status_code == 200
    assert item_key not in fake_cache.data
    assert list_key not in fake_cache.data

    refreshed = client.get(
        f"/api/v1/users/{another_user['id']}",
        headers=admin["headers"],
    )
    assert refreshed.status_code == 200
    assert refreshed.json()["full_name"] == "José Atualizado"


def test_get_user_ratelimit(client, user, rate_limit):
    response = client.get(
        f"/api/v1/users/{user["id"]}",
        headers=user["headers"]
    )

    assert response.status_code == 200

    for y in range(7):
        response = client.get(
            f"/api/v1/users/{user["id"]}",
            headers=user["headers"]
        )

    assert response.status_code == 429
    assert response.json() == {"detail":"6 per 1 minute"}
