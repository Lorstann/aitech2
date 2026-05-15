"""Integration tests for idea routes — covers US-006, US-007, US-008, US-009 ACs."""

import io

from fastapi.testclient import TestClient


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


IDEA_PAYLOAD = {
    "title": "Test Idea",
    "description": "A detailed description of the test idea.",
    "category": "Other",
    "expected_impact": "Saves 10 hours per week.",
}


class TestCreateIdea:
    def test_create_idea_success(self, client: TestClient, submitter_token: str) -> None:
        resp = client.post("/ideas", json=IDEA_PAYLOAD, headers=_auth_headers(submitter_token))
        assert resp.status_code == 201
        data = resp.json()
        assert data["status"] == "submitted"
        assert data["title"] == "Test Idea"
        assert data["attachment"] is None

    def test_create_idea_invalid_category(self, client: TestClient, submitter_token: str) -> None:
        payload = {**IDEA_PAYLOAD, "category": "Invalid Category"}
        resp = client.post("/ideas", json=payload, headers=_auth_headers(submitter_token))
        assert resp.status_code == 422

    def test_create_idea_missing_field(self, client: TestClient, submitter_token: str) -> None:
        payload = {k: v for k, v in IDEA_PAYLOAD.items() if k != "title"}
        resp = client.post("/ideas", json=payload, headers=_auth_headers(submitter_token))
        assert resp.status_code == 422

    def test_admin_cannot_create_idea(self, client: TestClient, admin_token: str) -> None:
        resp = client.post("/ideas", json=IDEA_PAYLOAD, headers=_auth_headers(admin_token))
        assert resp.status_code == 403


class TestListMyIdeas:
    def test_list_mine_empty(self, client: TestClient, submitter_token: str) -> None:
        resp = client.get("/ideas/mine", headers=_auth_headers(submitter_token))
        assert resp.status_code == 200
        assert resp.json()["total"] == 0
        assert resp.json()["items"] == []

    def test_list_mine_paginated(self, client: TestClient, submitter_token: str) -> None:
        for i in range(3):
            client.post("/ideas", json={**IDEA_PAYLOAD, "title": f"Idea {i}"}, headers=_auth_headers(submitter_token))
        resp = client.get("/ideas/mine?page=1&page_size=2", headers=_auth_headers(submitter_token))
        assert resp.status_code == 200
        data = resp.json()
        assert data["total"] == 3
        assert len(data["items"]) == 2


class TestGetIdeaDetail:
    def test_get_own_idea(self, client: TestClient, submitter_token: str) -> None:
        create_resp = client.post("/ideas", json=IDEA_PAYLOAD, headers=_auth_headers(submitter_token))
        idea_id = create_resp.json()["id"]
        resp = client.get(f"/ideas/{idea_id}", headers=_auth_headers(submitter_token))
        assert resp.status_code == 200
        assert resp.json()["id"] == idea_id

    def test_get_other_submitters_idea_returns_403(
        self, client: TestClient, submitter_token: str, admin_user, admin_token: str
    ) -> None:
        # Admin creates an idea via a second submitter user

        # Create a second submitter directly in the DB
        # We'll use the client fixture's db via a workaround: register a second user
        client.post(
            "/auth/register",
            json={"email": "other@example.com", "password": "Password1!"},
        )
        login2 = client.post(
            "/auth/login",
            json={"email": "other@example.com", "password": "Password1!"},
        )
        token2 = login2.json()["access_token"]
        create_resp = client.post(
            "/ideas", json=IDEA_PAYLOAD, headers={"Authorization": f"Bearer {token2}"}
        )
        other_idea_id = create_resp.json()["id"]

        resp = client.get(f"/ideas/{other_idea_id}", headers=_auth_headers(submitter_token))
        assert resp.status_code == 403


class TestAttachment:
    def _make_fake_pdf(self) -> bytes:
        """Return minimal PDF magic bytes."""
        return b"%PDF-1.4 fake content"

    def test_upload_attachment_success(self, client: TestClient, submitter_token: str) -> None:
        create_resp = client.post("/ideas", json=IDEA_PAYLOAD, headers=_auth_headers(submitter_token))
        idea_id = create_resp.json()["id"]

        fake_pdf = self._make_fake_pdf()
        resp = client.post(
            f"/ideas/{idea_id}/attachment",
            files={"file": ("test.pdf", io.BytesIO(fake_pdf), "application/pdf")},
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 201
        data = resp.json()
        assert data["display_filename"] == "test.pdf"

    def test_duplicate_attachment_returns_400(self, client: TestClient, submitter_token: str) -> None:
        create_resp = client.post("/ideas", json=IDEA_PAYLOAD, headers=_auth_headers(submitter_token))
        idea_id = create_resp.json()["id"]
        fake_pdf = self._make_fake_pdf()

        client.post(
            f"/ideas/{idea_id}/attachment",
            files={"file": ("test.pdf", io.BytesIO(fake_pdf), "application/pdf")},
            headers=_auth_headers(submitter_token),
        )
        resp = client.post(
            f"/ideas/{idea_id}/attachment",
            files={"file": ("test2.pdf", io.BytesIO(fake_pdf), "application/pdf")},
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 400

    def test_invalid_mime_returns_422(self, client: TestClient, submitter_token: str) -> None:
        create_resp = client.post("/ideas", json=IDEA_PAYLOAD, headers=_auth_headers(submitter_token))
        idea_id = create_resp.json()["id"]

        # Send bytes that don't match any known file type magic bytes
        resp = client.post(
            f"/ideas/{idea_id}/attachment",
            files={"file": ("shell.sh", io.BytesIO(b"#!/bin/bash\necho hi"), "text/x-shellscript")},
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 422

    def test_oversized_file_returns_422(self, client: TestClient, submitter_token: str) -> None:
        create_resp = client.post("/ideas", json=IDEA_PAYLOAD, headers=_auth_headers(submitter_token))
        idea_id = create_resp.json()["id"]

        # Create fake PDF header + 11 MB of data
        oversized = b"%PDF-1.4" + b"X" * (11 * 1024 * 1024)
        resp = client.post(
            f"/ideas/{idea_id}/attachment",
            files={"file": ("big.pdf", io.BytesIO(oversized), "application/pdf")},
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 422


# ---------------------------------------------------------------------------
# Phase 2 — extra_fields validation (US-022)
# ---------------------------------------------------------------------------

PROCESS_IMPROVEMENT_PAYLOAD = {
    "title": "Process Idea",
    "description": "We can improve this process significantly.",
    "category": "Process Improvement",
    "expected_impact": "Save 5 hours per week.",
    "extra_fields": {
        "affected_team": "Engineering",
        "time_saved_hours_per_week": 5.0,
        "involves_automation": True,
    },
}

COST_REDUCTION_PAYLOAD = {
    "title": "Cost Idea",
    "description": "Reduce costs by optimising vendor contracts.",
    "category": "Cost Reduction",
    "expected_impact": "Save $50k per year.",
    "extra_fields": {
        "estimated_savings_usd": 50000.0,
        "payback_period_months": 12,
    },
}


class TestExtraFields:
    def test_create_idea_with_valid_extra_fields(
        self, client: TestClient, submitter_token: str
    ) -> None:
        resp = client.post(
            "/ideas", json=PROCESS_IMPROVEMENT_PAYLOAD, headers=_auth_headers(submitter_token)
        )
        assert resp.status_code == 201
        data = resp.json()
        assert data["extra_fields"]["affected_team"] == "Engineering"
        assert data["extra_fields"]["time_saved_hours_per_week"] == 5.0

    def test_extra_fields_returned_in_detail(
        self, client: TestClient, submitter_token: str
    ) -> None:
        create_resp = client.post(
            "/ideas", json=PROCESS_IMPROVEMENT_PAYLOAD, headers=_auth_headers(submitter_token)
        )
        idea_id = create_resp.json()["id"]
        resp = client.get(f"/ideas/{idea_id}", headers=_auth_headers(submitter_token))
        assert resp.status_code == 200
        assert resp.json()["extra_fields"]["affected_team"] == "Engineering"

    def test_extra_fields_returned_in_list(
        self, client: TestClient, submitter_token: str
    ) -> None:
        client.post(
            "/ideas", json=COST_REDUCTION_PAYLOAD, headers=_auth_headers(submitter_token)
        )
        resp = client.get("/ideas/mine", headers=_auth_headers(submitter_token))
        assert resp.status_code == 200
        items = resp.json()["items"]
        assert len(items) == 1
        assert "extra_fields" in items[0]

    def test_invalid_extra_fields_returns_422(
        self, client: TestClient, submitter_token: str
    ) -> None:
        payload = {
            "title": "Process Idea",
            "description": "We can improve this process.",
            "category": "Process Improvement",
            "expected_impact": "Save time.",
            "extra_fields": {
                # Missing required `affected_team`
                "time_saved_hours_per_week": 3.0,
            },
        }
        resp = client.post("/ideas", json=payload, headers=_auth_headers(submitter_token))
        assert resp.status_code == 422

    def test_no_extra_fields_returns_empty_dict(
        self, client: TestClient, submitter_token: str
    ) -> None:
        resp = client.post("/ideas", json=IDEA_PAYLOAD, headers=_auth_headers(submitter_token))
        assert resp.status_code == 201
        data = resp.json()
        assert data["extra_fields"] == {}
