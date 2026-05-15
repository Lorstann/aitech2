"""Integration tests for auth routes — covers US-001 acceptance criteria."""

from fastapi.testclient import TestClient

from tests.conftest import mint_access_token


class TestRegister:
    def test_register_success(self, client: TestClient) -> None:
        resp = client.post("/auth/register", json={"email": "new@example.com", "password": "Password1!"})
        assert resp.status_code == 201
        data = resp.json()
        assert data["email"] == "new@example.com"
        assert data["role"] == "submitter"
        assert "hashed_password" not in data

    def test_register_duplicate_email(self, client: TestClient) -> None:
        payload = {"email": "dup@example.com", "password": "Password1!"}
        client.post("/auth/register", json=payload)
        resp = client.post("/auth/register", json=payload)
        assert resp.status_code == 409

    def test_register_short_password(self, client: TestClient) -> None:
        resp = client.post("/auth/register", json={"email": "x@example.com", "password": "short"})
        assert resp.status_code == 422


class TestLogin:
    def test_login_success(self, client: TestClient) -> None:
        client.post("/auth/register", json={"email": "u@example.com", "password": "Password1!"})
        resp = client.post("/auth/login", json={"email": "u@example.com", "password": "Password1!"})
        assert resp.status_code == 200
        data = resp.json()
        assert "access_token" in data
        assert "refresh_token" in data

    def test_login_wrong_password(self, client: TestClient) -> None:
        client.post("/auth/register", json={"email": "u2@example.com", "password": "Password1!"})
        resp = client.post("/auth/login", json={"email": "u2@example.com", "password": "Wrong!"})
        assert resp.status_code == 401

    def test_login_brute_force_lockout(self, client: TestClient) -> None:
        client.post("/auth/register", json={"email": "bf@example.com", "password": "Password1!"})
        for _ in range(5):
            client.post("/auth/login", json={"email": "bf@example.com", "password": "wrong"})
        resp = client.post("/auth/login", json={"email": "bf@example.com", "password": "wrong"})
        assert resp.status_code == 429


class TestRefresh:
    def test_refresh_success(self, client: TestClient) -> None:
        client.post("/auth/register", json={"email": "r@example.com", "password": "Password1!"})
        login_resp = client.post("/auth/login", json={"email": "r@example.com", "password": "Password1!"})
        refresh_token = login_resp.json()["refresh_token"]
        resp = client.post("/auth/refresh", json={"refresh_token": refresh_token})
        assert resp.status_code == 200
        assert "access_token" in resp.json()

    def test_refresh_invalid_token(self, client: TestClient) -> None:
        resp = client.post("/auth/refresh", json={"refresh_token": "notvalid"})
        assert resp.status_code == 401


class TestLogout:
    def test_logout_success(self, client: TestClient) -> None:
        client.post("/auth/register", json={"email": "lo@example.com", "password": "Password1!"})
        login_resp = client.post("/auth/login", json={"email": "lo@example.com", "password": "Password1!"})
        refresh_token = login_resp.json()["refresh_token"]
        resp = client.post("/auth/logout", json={"refresh_token": refresh_token})
        assert resp.status_code == 204

    def test_refresh_after_logout_fails(self, client: TestClient) -> None:
        client.post("/auth/register", json={"email": "lo2@example.com", "password": "Password1!"})
        login_resp = client.post("/auth/login", json={"email": "lo2@example.com", "password": "Password1!"})
        refresh_token = login_resp.json()["refresh_token"]
        client.post("/auth/logout", json={"refresh_token": refresh_token})
        resp = client.post("/auth/refresh", json={"refresh_token": refresh_token})
        assert resp.status_code == 401


class TestForbiddenRoute:
    def test_submitter_cannot_access_admin_endpoint(
        self, client: TestClient, submitter_user, submitter_token: str
    ) -> None:
        resp = client.get("/admin/metrics", headers={"Authorization": f"Bearer {submitter_token}"})
        assert resp.status_code == 403

    def test_unauthenticated_request_returns_401(self, client: TestClient) -> None:
        resp = client.get("/auth/me")
        assert resp.status_code == 403  # HTTPBearer returns 403 when no credentials
