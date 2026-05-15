"""Integration tests for user management and admin routes — US-016 through US-020 ACs."""

import pytest
from fastapi.testclient import TestClient


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


class TestListUsers:
    def test_admin_can_list_users(self, client: TestClient, admin_token: str, submitter_user) -> None:
        resp = client.get("/users", headers=_auth(admin_token))
        assert resp.status_code == 200
        data = resp.json()
        assert data["total"] >= 1
        assert any(u["role"] == "submitter" for u in data["items"])

    def test_search_by_email(self, client: TestClient, admin_token: str, submitter_user) -> None:
        resp = client.get("/users?q=submitter", headers=_auth(admin_token))
        assert resp.status_code == 200
        assert resp.json()["total"] >= 1

    def test_submitter_cannot_list_users(self, client: TestClient, submitter_token: str) -> None:
        resp = client.get("/users", headers=_auth(submitter_token))
        assert resp.status_code == 403


class TestUpdateUser:
    def test_change_role(self, client: TestClient, admin_token: str, submitter_user, admin_user) -> None:
        resp = client.patch(
            f"/users/{submitter_user.id}",
            json={"role": "admin"},
            headers=_auth(admin_token),
        )
        assert resp.status_code == 200
        assert resp.json()["role"] == "admin"

    def test_deactivate_user(self, client: TestClient, admin_token: str, submitter_user, admin_user) -> None:
        resp = client.patch(
            f"/users/{submitter_user.id}",
            json={"is_active": False},
            headers=_auth(admin_token),
        )
        assert resp.status_code == 200
        assert resp.json()["is_active"] is False

    def test_deactivated_user_gets_401(
        self, client: TestClient, admin_token: str, submitter_user, admin_user
    ) -> None:
        # Deactivate submitter
        client.patch(
            f"/users/{submitter_user.id}",
            json={"is_active": False},
            headers=_auth(admin_token),
        )
        # Try to use submitter's token — get_current_user checks is_active from DB
        from tests.conftest import mint_access_token

        token = mint_access_token(submitter_user.id)
        resp = client.get("/auth/me", headers=_auth(token))
        assert resp.status_code == 401

    def test_invalid_role_returns_422(
        self, client: TestClient, admin_token: str, submitter_user, admin_user
    ) -> None:
        resp = client.patch(
            f"/users/{submitter_user.id}",
            json={"role": "superuser"},
            headers=_auth(admin_token),
        )
        assert resp.status_code == 422

    def test_submitter_cannot_patch_user(
        self, client: TestClient, submitter_token: str, submitter_user
    ) -> None:
        resp = client.patch(
            f"/users/{submitter_user.id}",
            json={"role": "admin"},
            headers=_auth(submitter_token),
        )
        assert resp.status_code == 403


class TestAdminMetrics:
    def test_metrics_returns_counts(self, client: TestClient, admin_token: str) -> None:
        resp = client.get("/admin/metrics", headers=_auth(admin_token))
        assert resp.status_code == 200
        data = resp.json()
        assert "total_submissions" in data
        assert "avg_turnaround_business_days" in data

    def test_metrics_with_no_evaluations(self, client: TestClient, admin_token: str) -> None:
        resp = client.get("/admin/metrics", headers=_auth(admin_token))
        assert resp.status_code == 200
        assert resp.json()["avg_turnaround_business_days"] is None

    def test_submitter_cannot_access_metrics(
        self, client: TestClient, submitter_token: str
    ) -> None:
        resp = client.get("/admin/metrics", headers=_auth(submitter_token))
        assert resp.status_code == 403
