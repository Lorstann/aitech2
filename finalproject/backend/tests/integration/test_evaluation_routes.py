"""Integration tests for evaluation routes — US-013, US-014 ACs."""

import pytest
from fastapi.testclient import TestClient


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


IDEA_PAYLOAD = {
    "title": "Eval Test Idea",
    "description": "A detailed description.",
    "category": "Process Improvement",
    "expected_impact": "Big impact.",
}


def _create_idea(client: TestClient, token: str) -> int:
    resp = client.post("/ideas", json=IDEA_PAYLOAD, headers=_auth_headers(token))
    assert resp.status_code == 201
    return resp.json()["id"]


class TestClaimIdea:
    def test_claim_submitted_idea(
        self, client: TestClient, submitter_token: str, admin_token: str
    ) -> None:
        idea_id = _create_idea(client, submitter_token)
        resp = client.patch(
            f"/ideas/{idea_id}/status",
            json={"status": "under_review"},
            headers=_auth_headers(admin_token),
        )
        assert resp.status_code == 200
        assert resp.json()["status"] == "under_review"

    def test_claim_already_claimed_returns_409(
        self, client: TestClient, submitter_token: str, admin_token: str
    ) -> None:
        idea_id = _create_idea(client, submitter_token)
        client.patch(
            f"/ideas/{idea_id}/status",
            json={"status": "under_review"},
            headers=_auth_headers(admin_token),
        )
        resp = client.patch(
            f"/ideas/{idea_id}/status",
            json={"status": "under_review"},
            headers=_auth_headers(admin_token),
        )
        assert resp.status_code == 409

    def test_submitter_cannot_claim(
        self, client: TestClient, submitter_token: str
    ) -> None:
        idea_id = _create_idea(client, submitter_token)
        resp = client.patch(
            f"/ideas/{idea_id}/status",
            json={"status": "under_review"},
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 403


class TestRecordDecision:
    def _claim(self, client: TestClient, idea_id: int, admin_token: str) -> None:
        client.patch(
            f"/ideas/{idea_id}/status",
            json={"status": "under_review"},
            headers=_auth_headers(admin_token),
        )

    def test_accept_with_comment(
        self, client: TestClient, submitter_token: str, admin_token: str
    ) -> None:
        idea_id = _create_idea(client, submitter_token)
        self._claim(client, idea_id, admin_token)
        resp = client.patch(
            f"/ideas/{idea_id}/status",
            json={"status": "accepted", "comment": "Great idea!"},
            headers=_auth_headers(admin_token),
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "accepted"
        assert data["evaluation"]["decision"] == "accepted"
        assert data["evaluation"]["comment"] == "Great idea!"

    def test_reject_with_comment(
        self, client: TestClient, submitter_token: str, admin_token: str
    ) -> None:
        idea_id = _create_idea(client, submitter_token)
        self._claim(client, idea_id, admin_token)
        resp = client.patch(
            f"/ideas/{idea_id}/status",
            json={"status": "rejected", "comment": "Not feasible."},
            headers=_auth_headers(admin_token),
        )
        assert resp.status_code == 200
        assert resp.json()["status"] == "rejected"

    def test_decide_without_comment_returns_422(
        self, client: TestClient, submitter_token: str, admin_token: str
    ) -> None:
        idea_id = _create_idea(client, submitter_token)
        self._claim(client, idea_id, admin_token)
        resp = client.patch(
            f"/ideas/{idea_id}/status",
            json={"status": "accepted"},
            headers=_auth_headers(admin_token),
        )
        assert resp.status_code == 422

    def test_decide_on_submitted_returns_422(
        self, client: TestClient, submitter_token: str, admin_token: str
    ) -> None:
        idea_id = _create_idea(client, submitter_token)
        resp = client.patch(
            f"/ideas/{idea_id}/status",
            json={"status": "accepted", "comment": "Skipping under_review"},
            headers=_auth_headers(admin_token),
        )
        assert resp.status_code == 422

    def test_decide_on_terminal_returns_422(
        self, client: TestClient, submitter_token: str, admin_token: str
    ) -> None:
        idea_id = _create_idea(client, submitter_token)
        self._claim(client, idea_id, admin_token)
        client.patch(
            f"/ideas/{idea_id}/status",
            json={"status": "accepted", "comment": "First decision"},
            headers=_auth_headers(admin_token),
        )
        resp = client.patch(
            f"/ideas/{idea_id}/status",
            json={"status": "rejected", "comment": "Trying again"},
            headers=_auth_headers(admin_token),
        )
        assert resp.status_code == 422

    def test_notification_created(
        self, client: TestClient, submitter_token: str, admin_token: str, db
    ) -> None:
        from app.models.notification import Notification

        idea_id = _create_idea(client, submitter_token)
        self._claim(client, idea_id, admin_token)
        resp = client.patch(
            f"/ideas/{idea_id}/status",
            json={"status": "accepted", "comment": "Well done!"},
            headers=_auth_headers(admin_token),
        )
        assert resp.status_code == 200
        db.expire_all()
        notifications = db.query(Notification).filter(Notification.idea_id == idea_id).all()
        assert len(notifications) >= 1
        types = [n.notification_type for n in notifications]
        assert any("accepted" in t for t in types)


class TestListAllIdeas:
    def test_admin_can_list_all(
        self, client: TestClient, submitter_token: str, admin_token: str
    ) -> None:
        _create_idea(client, submitter_token)
        resp = client.get("/ideas", headers=_auth_headers(admin_token))
        assert resp.status_code == 200
        assert resp.json()["total"] >= 1

    def test_filter_by_status(
        self, client: TestClient, submitter_token: str, admin_token: str
    ) -> None:
        idea_id = _create_idea(client, submitter_token)
        client.patch(
            f"/ideas/{idea_id}/status",
            json={"status": "under_review"},
            headers=_auth_headers(admin_token),
        )
        resp = client.get("/ideas?status=under_review", headers=_auth_headers(admin_token))
        assert resp.status_code == 200
        assert all(i["status"] == "under_review" for i in resp.json()["items"])

    def test_submitter_cannot_list_all(
        self, client: TestClient, submitter_token: str
    ) -> None:
        resp = client.get("/ideas", headers=_auth_headers(submitter_token))
        assert resp.status_code == 403
