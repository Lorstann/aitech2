"""Integration tests for idea routes — covers US-006, US-007, US-008, US-009, US-021 ACs."""

import io
import json

from fastapi.testclient import TestClient


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


# ---------------------------------------------------------------------------
# Helper: build multipart form-data for POST /ideas (US-021)
# ---------------------------------------------------------------------------

def _idea_form(payload: dict) -> dict:
    """Convert an idea payload dict to form data (extra_fields → JSON string)."""
    extra = payload.get("extra_fields")
    return {
        "title": payload["title"],
        "description": payload["description"],
        "category": payload["category"],
        "expected_impact": payload["expected_impact"],
        "extra_fields_json": json.dumps(extra) if extra else "{}",
    }


IDEA_PAYLOAD = {
    "title": "Test Idea",
    "description": "A detailed description of the test idea.",
    "category": "Other",
    "expected_impact": "Saves 10 hours per week.",
}


def _make_fake_pdf() -> bytes:
    """Return minimal bytes that pass filetype magic-byte detection for PDF."""
    return b"%PDF-1.4 fake content"


class TestCreateIdea:
    def test_create_idea_success(self, client: TestClient, submitter_token: str) -> None:
        resp = client.post("/ideas", data=_idea_form(IDEA_PAYLOAD), headers=_auth_headers(submitter_token))
        assert resp.status_code == 201
        data = resp.json()
        assert data["status"] == "submitted"
        assert data["title"] == "Test Idea"
        assert data["attachment"] is None

    def test_create_idea_invalid_category(self, client: TestClient, submitter_token: str) -> None:
        payload = {**IDEA_PAYLOAD, "category": "Invalid Category"}
        resp = client.post("/ideas", data=_idea_form(payload), headers=_auth_headers(submitter_token))
        assert resp.status_code == 422

    def test_create_idea_missing_field(self, client: TestClient, submitter_token: str) -> None:
        form = _idea_form(IDEA_PAYLOAD)
        del form["title"]
        resp = client.post("/ideas", data=form, headers=_auth_headers(submitter_token))
        assert resp.status_code == 422

    def test_admin_cannot_create_idea(self, client: TestClient, admin_token: str) -> None:
        resp = client.post("/ideas", data=_idea_form(IDEA_PAYLOAD), headers=_auth_headers(admin_token))
        assert resp.status_code == 403


class TestListMyIdeas:
    def test_list_mine_empty(self, client: TestClient, submitter_token: str) -> None:
        resp = client.get("/ideas/mine", headers=_auth_headers(submitter_token))
        assert resp.status_code == 200
        assert resp.json()["total"] == 0
        assert resp.json()["items"] == []

    def test_list_mine_paginated(self, client: TestClient, submitter_token: str) -> None:
        for i in range(3):
            form = _idea_form({**IDEA_PAYLOAD, "title": f"Idea {i}"})
            client.post("/ideas", data=form, headers=_auth_headers(submitter_token))
        resp = client.get("/ideas/mine?page=1&page_size=2", headers=_auth_headers(submitter_token))
        assert resp.status_code == 200
        data = resp.json()
        assert data["total"] == 3
        assert len(data["items"]) == 2


class TestGetIdeaDetail:
    def test_get_own_idea(self, client: TestClient, submitter_token: str) -> None:
        create_resp = client.post("/ideas", data=_idea_form(IDEA_PAYLOAD), headers=_auth_headers(submitter_token))
        idea_id = create_resp.json()["id"]
        resp = client.get(f"/ideas/{idea_id}", headers=_auth_headers(submitter_token))
        assert resp.status_code == 200
        assert resp.json()["id"] == idea_id

    def test_get_other_submitters_idea_returns_403(
        self, client: TestClient, submitter_token: str, admin_user, admin_token: str
    ) -> None:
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
            "/ideas", data=_idea_form(IDEA_PAYLOAD), headers={"Authorization": f"Bearer {token2}"}
        )
        other_idea_id = create_resp.json()["id"]

        resp = client.get(f"/ideas/{other_idea_id}", headers=_auth_headers(submitter_token))
        assert resp.status_code == 403


class TestMultiFileAttachment:
    """US-021: file attachments submitted together with the idea via multipart POST."""

    def test_create_idea_no_attachments(self, client: TestClient, submitter_token: str) -> None:
        """US-021 AC-5: no files → idea created, attachment field is None."""
        resp = client.post("/ideas", data=_idea_form(IDEA_PAYLOAD), headers=_auth_headers(submitter_token))
        assert resp.status_code == 201
        assert resp.json()["attachment"] is None

    def test_create_idea_with_pdf_attachment(self, client: TestClient, submitter_token: str) -> None:
        """US-021 AC-1: one PDF file → 201, attachment row created."""
        resp = client.post(
            "/ideas",
            data=_idea_form(IDEA_PAYLOAD),
            files=[("attachments", ("doc.pdf", io.BytesIO(_make_fake_pdf()), "application/pdf"))],
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 201

    def test_create_idea_with_multiple_attachments(self, client: TestClient, submitter_token: str) -> None:
        """US-021 AC-1: three PDF files → 201."""
        pdf = _make_fake_pdf()
        resp = client.post(
            "/ideas",
            data=_idea_form(IDEA_PAYLOAD),
            files=[
                ("attachments", ("a.pdf", io.BytesIO(pdf), "application/pdf")),
                ("attachments", ("b.pdf", io.BytesIO(pdf), "application/pdf")),
                ("attachments", ("c.pdf", io.BytesIO(pdf), "application/pdf")),
            ],
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 201

    def test_too_many_files_returns_422(self, client: TestClient, submitter_token: str) -> None:
        """US-021 AC-2: > 5 files → 422 before idea is created."""
        pdf = _make_fake_pdf()
        files = [("attachments", (f"f{i}.pdf", io.BytesIO(pdf), "application/pdf")) for i in range(6)]
        resp = client.post(
            "/ideas",
            data=_idea_form(IDEA_PAYLOAD),
            files=files,
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 422

    def test_invalid_mime_returns_422(self, client: TestClient, submitter_token: str) -> None:
        """US-021 AC-3: unsupported file type → 422, idea NOT created (AC-7)."""
        resp = client.post(
            "/ideas",
            data=_idea_form(IDEA_PAYLOAD),
            files=[("attachments", ("shell.sh", io.BytesIO(b"#!/bin/bash\necho hi"), "text/x-shellscript"))],
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 422
        # Verify no idea was persisted (orphan check)
        list_resp = client.get("/ideas/mine", headers=_auth_headers(submitter_token))
        assert list_resp.json()["total"] == 0

    def test_oversized_file_returns_422(self, client: TestClient, submitter_token: str) -> None:
        """US-021 AC-4: file > 10 MB → 422."""
        oversized = b"%PDF-1.4" + b"X" * (11 * 1024 * 1024)
        resp = client.post(
            "/ideas",
            data=_idea_form(IDEA_PAYLOAD),
            files=[("attachments", ("big.pdf", io.BytesIO(oversized), "application/pdf"))],
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 422


# ---------------------------------------------------------------------------
# Phase 2 — extra_fields validation (US-022 → now US-007 in original spec)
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
            "/ideas", data=_idea_form(PROCESS_IMPROVEMENT_PAYLOAD), headers=_auth_headers(submitter_token)
        )
        assert resp.status_code == 201
        data = resp.json()
        assert data["extra_fields"]["affected_team"] == "Engineering"
        assert data["extra_fields"]["time_saved_hours_per_week"] == 5.0

    def test_extra_fields_returned_in_detail(
        self, client: TestClient, submitter_token: str
    ) -> None:
        create_resp = client.post(
            "/ideas", data=_idea_form(PROCESS_IMPROVEMENT_PAYLOAD), headers=_auth_headers(submitter_token)
        )
        idea_id = create_resp.json()["id"]
        resp = client.get(f"/ideas/{idea_id}", headers=_auth_headers(submitter_token))
        assert resp.status_code == 200
        assert resp.json()["extra_fields"]["affected_team"] == "Engineering"

    def test_extra_fields_returned_in_list(
        self, client: TestClient, submitter_token: str
    ) -> None:
        client.post(
            "/ideas", data=_idea_form(COST_REDUCTION_PAYLOAD), headers=_auth_headers(submitter_token)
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
        resp = client.post("/ideas", data=_idea_form(payload), headers=_auth_headers(submitter_token))
        assert resp.status_code == 422

    def test_no_extra_fields_returns_empty_dict(
        self, client: TestClient, submitter_token: str
    ) -> None:
        resp = client.post("/ideas", data=_idea_form(IDEA_PAYLOAD), headers=_auth_headers(submitter_token))
        assert resp.status_code == 201
        data = resp.json()
        assert data["extra_fields"] == {}


# ---------------------------------------------------------------------------
# Phase 4 — US-024: Save Idea as Draft
# ---------------------------------------------------------------------------


class TestDraftCreation:
    """US-024: POST /ideas with intent=draft creates a draft; evaluator/admin queue excludes it."""

    def test_create_draft_with_title_and_category_returns_draft_status(
        self, client: TestClient, submitter_token: str
    ) -> None:
        resp = client.post(
            "/ideas",
            data={"title": "My Draft", "category": "Other", "intent": "draft"},
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 201
        data = resp.json()
        assert data["status"] == "draft"
        assert data["title"] == "My Draft"
        assert data["updated_at"] is not None

    def test_create_draft_without_description_succeeds(
        self, client: TestClient, submitter_token: str
    ) -> None:
        resp = client.post(
            "/ideas",
            data={"title": "Partial Draft", "category": "Cost Reduction", "intent": "draft"},
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 201
        assert resp.json()["status"] == "draft"

    def test_create_draft_without_title_returns_422(
        self, client: TestClient, submitter_token: str
    ) -> None:
        resp = client.post(
            "/ideas",
            data={"category": "Other", "intent": "draft"},
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 422

    def test_draft_excluded_from_admin_list(
        self, client: TestClient, submitter_token: str, admin_token: str
    ) -> None:
        # Create a draft
        client.post(
            "/ideas",
            data={"title": "Hidden Draft", "category": "Other", "intent": "draft"},
            headers=_auth_headers(submitter_token),
        )
        # Admin list should NOT include it
        resp = client.get("/ideas", headers=_auth_headers(admin_token))
        assert resp.status_code == 200
        items = resp.json()["items"]
        assert all(i["status"] != "draft" for i in items)
        assert not any(i["title"] == "Hidden Draft" for i in items)

    def test_draft_excluded_from_admin_list_when_no_status_filter(
        self, client: TestClient, submitter_token: str, admin_token: str
    ) -> None:
        # Create one submitted idea and one draft
        client.post("/ideas", data=_idea_form(IDEA_PAYLOAD), headers=_auth_headers(submitter_token))
        client.post(
            "/ideas",
            data={"title": "Draft Only", "category": "Other", "intent": "draft"},
            headers=_auth_headers(submitter_token),
        )
        resp = client.get("/ideas", headers=_auth_headers(admin_token))
        assert resp.status_code == 200
        data = resp.json()
        assert data["total"] == 1
        assert data["items"][0]["status"] == "submitted"

    def test_draft_visible_in_submitter_own_list(
        self, client: TestClient, submitter_token: str
    ) -> None:
        client.post(
            "/ideas",
            data={"title": "My Draft", "category": "Other", "intent": "draft"},
            headers=_auth_headers(submitter_token),
        )
        resp = client.get("/ideas/mine", headers=_auth_headers(submitter_token))
        assert resp.status_code == 200
        items = resp.json()["items"]
        assert any(i["status"] == "draft" for i in items)

    def test_create_draft_with_attachment_preserves_file(
        self, client: TestClient, submitter_token: str
    ) -> None:
        resp = client.post(
            "/ideas",
            data={"title": "Draft With File", "category": "Other", "intent": "draft"},
            files=[("attachments", ("doc.pdf", io.BytesIO(_make_fake_pdf()), "application/pdf"))],
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 201
        idea_id = resp.json()["id"]
        att_resp = client.get(f"/ideas/{idea_id}/attachments", headers=_auth_headers(submitter_token))
        assert att_resp.status_code == 200
        assert len(att_resp.json()) == 1
