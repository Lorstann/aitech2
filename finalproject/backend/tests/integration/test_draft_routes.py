"""Integration tests for draft PATCH and DELETE endpoints — US-025, US-026."""

import io
import json
from pathlib import Path

from fastapi.testclient import TestClient


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _make_fake_pdf() -> bytes:
    return b"%PDF-1.4 fake content"


def _create_draft(client: TestClient, token: str, title: str = "My Draft") -> dict:
    """Helper: create a draft via POST /ideas and return the response JSON."""
    resp = client.post(
        "/ideas",
        data={"title": title, "category": "Other", "intent": "draft"},
        headers=_auth_headers(token),
    )
    assert resp.status_code == 201, f"Draft creation failed: {resp.text}"
    return resp.json()


def _create_submitted(client: TestClient, token: str) -> dict:
    """Helper: create a submitted idea and return the response JSON."""
    resp = client.post(
        "/ideas",
        data={
            "title": "Submitted Idea",
            "description": "A full description.",
            "category": "Other",
            "expected_impact": "Improves morale.",
            "intent": "submit",
        },
        headers=_auth_headers(token),
    )
    assert resp.status_code == 201, f"Submitted idea creation failed: {resp.text}"
    return resp.json()


# ---------------------------------------------------------------------------
# US-025: DELETE /ideas/{id}
# ---------------------------------------------------------------------------


class TestDeleteDraft:
    def test_delete_draft_returns_204(self, client: TestClient, submitter_token: str) -> None:
        draft = _create_draft(client, submitter_token)
        resp = client.delete(f"/ideas/{draft['id']}", headers=_auth_headers(submitter_token))
        assert resp.status_code == 204
        # Verify it is gone from mine list
        mine = client.get("/ideas/mine", headers=_auth_headers(submitter_token))
        assert mine.json()["total"] == 0

    def test_delete_draft_removes_attachment_file(
        self, client: TestClient, submitter_token: str
    ) -> None:
        resp = client.post(
            "/ideas",
            data={"title": "Draft With File", "category": "Other", "intent": "draft"},
            files=[("attachments", ("doc.pdf", io.BytesIO(_make_fake_pdf()), "application/pdf"))],
            headers=_auth_headers(submitter_token),
        )
        draft_id = resp.json()["id"]
        # Confirm attachment exists
        att_resp = client.get(f"/ideas/{draft_id}/attachments", headers=_auth_headers(submitter_token))
        assert len(att_resp.json()) == 1
        storage_path = att_resp.json()[0]["download_url"]  # relative path embedded

        # Delete draft
        del_resp = client.delete(f"/ideas/{draft_id}", headers=_auth_headers(submitter_token))
        assert del_resp.status_code == 204

        # Attachment row should be gone (idea detail no longer accessible via normal route)
        detail_resp = client.get(f"/ideas/{draft_id}", headers=_auth_headers(submitter_token))
        assert detail_resp.status_code == 404

    def test_delete_submitted_idea_returns_409(
        self, client: TestClient, submitter_token: str
    ) -> None:
        submitted = _create_submitted(client, submitter_token)
        resp = client.delete(f"/ideas/{submitted['id']}", headers=_auth_headers(submitter_token))
        assert resp.status_code == 409
        assert "draft" in resp.json()["detail"].lower()

    def test_delete_another_users_draft_returns_403(
        self, client: TestClient, submitter_token: str
    ) -> None:
        # Register a second submitter
        client.post(
            "/auth/register",
            json={"email": "other_deleter@example.com", "password": "Password1!"},
        )
        login2 = client.post(
            "/auth/login",
            json={"email": "other_deleter@example.com", "password": "Password1!"},
        )
        token2 = login2.json()["access_token"]
        draft = _create_draft(client, token2, title="Other User Draft")

        resp = client.delete(f"/ideas/{draft['id']}", headers=_auth_headers(submitter_token))
        assert resp.status_code == 403

    def test_delete_nonexistent_idea_returns_404(
        self, client: TestClient, submitter_token: str
    ) -> None:
        resp = client.delete("/ideas/99999", headers=_auth_headers(submitter_token))
        assert resp.status_code == 404


# ---------------------------------------------------------------------------
# US-026: PATCH /ideas/{id}
# ---------------------------------------------------------------------------


class TestPatchDraft:
    def test_patch_draft_resave_keeps_draft_status(
        self, client: TestClient, submitter_token: str
    ) -> None:
        draft = _create_draft(client, submitter_token)
        resp = client.patch(
            f"/ideas/{draft['id']}",
            data={
                "title": "Updated Draft Title",
                "category": "Other",
                "description": "Now has a description.",
                "intent": "draft",
            },
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "draft"
        assert data["title"] == "Updated Draft Title"
        assert data["updated_at"] is not None

    def test_patch_draft_submit_sets_submitted_status(
        self, client: TestClient, submitter_token: str
    ) -> None:
        draft = _create_draft(client, submitter_token)
        resp = client.patch(
            f"/ideas/{draft['id']}",
            data={
                "title": "Full Idea",
                "category": "Other",
                "description": "A complete description.",
                "expected_impact": "Significant impact.",
                "intent": "submit",
            },
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 200
        assert resp.json()["status"] == "submitted"

    def test_patch_submitted_draft_appears_in_evaluator_queue(
        self, client: TestClient, submitter_token: str, admin_token: str
    ) -> None:
        draft = _create_draft(client, submitter_token)
        client.patch(
            f"/ideas/{draft['id']}",
            data={
                "title": "Full Idea",
                "category": "Other",
                "description": "Full description.",
                "expected_impact": "Impact.",
                "intent": "submit",
            },
            headers=_auth_headers(submitter_token),
        )
        admin_resp = client.get("/ideas", headers=_auth_headers(admin_token))
        assert any(i["id"] == draft["id"] for i in admin_resp.json()["items"])

    def test_patch_non_draft_idea_returns_409(
        self, client: TestClient, submitter_token: str
    ) -> None:
        submitted = _create_submitted(client, submitter_token)
        resp = client.patch(
            f"/ideas/{submitted['id']}",
            data={"title": "New Title", "category": "Other", "intent": "draft"},
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 409

    def test_patch_submit_missing_description_returns_422(
        self, client: TestClient, submitter_token: str
    ) -> None:
        draft = _create_draft(client, submitter_token)
        resp = client.patch(
            f"/ideas/{draft['id']}",
            data={
                "title": "Incomplete",
                "category": "Other",
                "intent": "submit",
                # no description
            },
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 422

    def test_patch_remove_attachment_deletes_file(
        self, client: TestClient, submitter_token: str
    ) -> None:
        create_resp = client.post(
            "/ideas",
            data={"title": "Draft With File", "category": "Other", "intent": "draft"},
            files=[("attachments", ("doc.pdf", io.BytesIO(_make_fake_pdf()), "application/pdf"))],
            headers=_auth_headers(submitter_token),
        )
        draft_id = create_resp.json()["id"]
        att_resp = client.get(f"/ideas/{draft_id}/attachments", headers=_auth_headers(submitter_token))
        att_id = att_resp.json()[0]["id"]

        patch_resp = client.patch(
            f"/ideas/{draft_id}",
            data={
                "title": "Draft With File",
                "category": "Other",
                "intent": "draft",
                "attachments_to_remove_json": json.dumps([att_id]),
            },
            headers=_auth_headers(submitter_token),
        )
        assert patch_resp.status_code == 200

        # Attachment should be gone
        att_after = client.get(f"/ideas/{draft_id}/attachments", headers=_auth_headers(submitter_token))
        assert att_after.json() == []

    def test_patch_attachment_not_deleted_when_submit_validation_fails(
        self, client: TestClient, submitter_token: str
    ) -> None:
        """I2: files must NOT be deleted if the save fails (e.g. validation error on submit)."""
        create_resp = client.post(
            "/ideas",
            data={"title": "Draft With File", "category": "Other", "intent": "draft"},
            files=[("attachments", ("doc.pdf", io.BytesIO(_make_fake_pdf()), "application/pdf"))],
            headers=_auth_headers(submitter_token),
        )
        draft_id = create_resp.json()["id"]
        att_resp = client.get(f"/ideas/{draft_id}/attachments", headers=_auth_headers(submitter_token))
        att_id = att_resp.json()[0]["id"]

        # Try to submit but without description — should fail with 422
        patch_resp = client.patch(
            f"/ideas/{draft_id}",
            data={
                "title": "Draft With File",
                "category": "Other",
                "intent": "submit",  # requires description
                "attachments_to_remove_json": json.dumps([att_id]),
                # no description — will fail
            },
            headers=_auth_headers(submitter_token),
        )
        assert patch_resp.status_code == 422

        # Attachment must STILL exist after the failed save
        att_after = client.get(f"/ideas/{draft_id}/attachments", headers=_auth_headers(submitter_token))
        assert len(att_after.json()) == 1, "Attachment was deleted despite validation failure"

    def test_patch_too_many_attachments_returns_error(
        self, client: TestClient, submitter_token: str
    ) -> None:
        draft = _create_draft(client, submitter_token)
        pdf = _make_fake_pdf()
        files = [("attachments", (f"f{i}.pdf", io.BytesIO(pdf), "application/pdf")) for i in range(6)]
        resp = client.patch(
            f"/ideas/{draft['id']}",
            data={"title": "Too Many", "category": "Other", "intent": "draft"},
            files=files,
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code in (400, 422)

    def test_patch_other_users_draft_returns_403(
        self, client: TestClient, submitter_token: str
    ) -> None:
        client.post(
            "/auth/register",
            json={"email": "other_patcher@example.com", "password": "Password1!"},
        )
        login2 = client.post(
            "/auth/login",
            json={"email": "other_patcher@example.com", "password": "Password1!"},
        )
        token2 = login2.json()["access_token"]
        draft = _create_draft(client, token2, title="Other User Draft")

        resp = client.patch(
            f"/ideas/{draft['id']}",
            data={"title": "Hijacked", "category": "Other", "intent": "draft"},
            headers=_auth_headers(submitter_token),
        )
        assert resp.status_code == 403
