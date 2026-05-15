"""Integration tests for file routes — covers US-021 and US-022 ACs."""

import io
import json
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


IDEA_FORM = {
    "title": "Attachment Test Idea",
    "description": "Testing file attachments.",
    "category": "Other",
    "expected_impact": "Improve process.",
    "extra_fields_json": "{}",
}


def _make_fake_pdf() -> bytes:
    """Minimal bytes that pass filetype magic-byte check for PDF."""
    return b"%PDF-1.4 fake content"


def _post_idea(client: TestClient, token: str) -> int:
    """Create an idea (no files) and return its id."""
    resp = client.post("/ideas", data=IDEA_FORM, headers=_auth_headers(token))
    assert resp.status_code == 201, resp.text
    return resp.json()["id"]


# ---------------------------------------------------------------------------
# GET /ideas/{idea_id}/attachments — US-022
# ---------------------------------------------------------------------------


class TestListAttachments:
    def test_empty_list_when_no_attachments(self, client: TestClient, submitter_token: str) -> None:
        """US-022 AC-1: idea with no attachments returns empty list."""
        idea_id = _post_idea(client, submitter_token)
        resp = client.get(f"/ideas/{idea_id}/attachments", headers=_auth_headers(submitter_token))
        assert resp.status_code == 200
        assert resp.json() == []

    def test_list_returns_attachments_in_order(
        self, client: TestClient, submitter_token: str, tmp_path: Path
    ) -> None:
        """US-022 AC-1: attachments returned ordered by uploaded_at ASC."""
        pdf = _make_fake_pdf()
        with patch("app.config.settings.file_storage_path", str(tmp_path)):
            resp = client.post(
                "/ideas",
                data=IDEA_FORM,
                files=[
                    ("attachments", ("first.pdf", io.BytesIO(pdf), "application/pdf")),
                    ("attachments", ("second.pdf", io.BytesIO(pdf), "application/pdf")),
                ],
                headers=_auth_headers(submitter_token),
            )
        assert resp.status_code == 201
        idea_id = resp.json()["id"]

        resp2 = client.get(f"/ideas/{idea_id}/attachments", headers=_auth_headers(submitter_token))
        assert resp2.status_code == 200
        items = resp2.json()
        assert len(items) == 2
        assert items[0]["display_filename"] == "first.pdf"
        assert items[1]["display_filename"] == "second.pdf"
        # download_url must be present and correctly formed
        assert items[0]["download_url"] == f"/attachments/{items[0]['id']}/download"

    def test_list_attachments_wrong_submitter_returns_403(
        self, client: TestClient, submitter_token: str
    ) -> None:
        """US-022 AC-3: another submitter cannot list attachments."""
        idea_id = _post_idea(client, submitter_token)

        client.post("/auth/register", json={"email": "sub2@example.com", "password": "Password1!"})
        login = client.post("/auth/login", json={"email": "sub2@example.com", "password": "Password1!"})
        token2 = login.json()["access_token"]

        resp = client.get(f"/ideas/{idea_id}/attachments", headers=_auth_headers(token2))
        assert resp.status_code == 403

    def test_list_attachments_unauthenticated_returns_401_or_403(
        self, client: TestClient, submitter_token: str
    ) -> None:
        idea_id = _post_idea(client, submitter_token)
        resp = client.get(f"/ideas/{idea_id}/attachments")
        assert resp.status_code in (401, 403)

    def test_list_idea_not_found_returns_404(
        self, client: TestClient, submitter_token: str
    ) -> None:
        resp = client.get("/ideas/9999/attachments", headers=_auth_headers(submitter_token))
        assert resp.status_code == 404


# ---------------------------------------------------------------------------
# GET /attachments/{attachment_id}/download — US-022
# ---------------------------------------------------------------------------


class TestDownloadAttachment:
    def test_download_returns_file(
        self, client: TestClient, submitter_token: str, tmp_path: Path
    ) -> None:
        """US-022 AC-2: file is streamed with correct Content-Disposition."""
        pdf = _make_fake_pdf()
        with patch("app.config.settings.file_storage_path", str(tmp_path)):
            create_resp = client.post(
                "/ideas",
                data=IDEA_FORM,
                files=[("attachments", ("doc.pdf", io.BytesIO(pdf), "application/pdf"))],
                headers=_auth_headers(submitter_token),
            )
        assert create_resp.status_code == 201
        idea_id = create_resp.json()["id"]

        list_resp = client.get(
            f"/ideas/{idea_id}/attachments", headers=_auth_headers(submitter_token)
        )
        attachment_id = list_resp.json()[0]["id"]

        with patch("app.config.settings.file_storage_path", str(tmp_path)):
            dl_resp = client.get(
                f"/attachments/{attachment_id}/download",
                headers=_auth_headers(submitter_token),
            )
        assert dl_resp.status_code == 200
        assert "attachment" in dl_resp.headers.get("content-disposition", "")

    def test_download_wrong_submitter_returns_403(
        self, client: TestClient, submitter_token: str, tmp_path: Path
    ) -> None:
        """US-022 AC-3: another submitter gets 403."""
        pdf = _make_fake_pdf()
        with patch("app.config.settings.file_storage_path", str(tmp_path)):
            create_resp = client.post(
                "/ideas",
                data=IDEA_FORM,
                files=[("attachments", ("doc.pdf", io.BytesIO(pdf), "application/pdf"))],
                headers=_auth_headers(submitter_token),
            )
        idea_id = create_resp.json()["id"]
        list_resp = client.get(
            f"/ideas/{idea_id}/attachments", headers=_auth_headers(submitter_token)
        )
        attachment_id = list_resp.json()[0]["id"]

        client.post("/auth/register", json={"email": "sub3@example.com", "password": "Password1!"})
        login = client.post("/auth/login", json={"email": "sub3@example.com", "password": "Password1!"})
        token2 = login.json()["access_token"]

        resp = client.get(f"/attachments/{attachment_id}/download", headers=_auth_headers(token2))
        assert resp.status_code == 403

    def test_download_stale_file_returns_404(
        self, client: TestClient, submitter_token: str, tmp_path: Path
    ) -> None:
        """US-022 AC-4: file deleted from disk → 404, not 500."""
        pdf = _make_fake_pdf()
        with patch("app.config.settings.file_storage_path", str(tmp_path)):
            create_resp = client.post(
                "/ideas",
                data=IDEA_FORM,
                files=[("attachments", ("doc.pdf", io.BytesIO(pdf), "application/pdf"))],
                headers=_auth_headers(submitter_token),
            )
        idea_id = create_resp.json()["id"]
        list_resp = client.get(
            f"/ideas/{idea_id}/attachments", headers=_auth_headers(submitter_token)
        )
        attachment_id = list_resp.json()[0]["id"]

        # Delete the file from disk to simulate a stale record
        for f in tmp_path.rglob("*.pdf"):
            f.unlink()

        with patch("app.config.settings.file_storage_path", str(tmp_path)):
            dl_resp = client.get(
                f"/attachments/{attachment_id}/download",
                headers=_auth_headers(submitter_token),
            )
        assert dl_resp.status_code == 404

    def test_download_attachment_not_found_returns_404(
        self, client: TestClient, submitter_token: str
    ) -> None:
        resp = client.get("/attachments/9999/download", headers=_auth_headers(submitter_token))
        assert resp.status_code == 404

    def test_admin_can_download_any_attachment(
        self, client: TestClient, submitter_token: str, admin_token: str, tmp_path: Path
    ) -> None:
        """Evaluators/admins can access any attachment."""
        pdf = _make_fake_pdf()
        with patch("app.config.settings.file_storage_path", str(tmp_path)):
            create_resp = client.post(
                "/ideas",
                data=IDEA_FORM,
                files=[("attachments", ("doc.pdf", io.BytesIO(pdf), "application/pdf"))],
                headers=_auth_headers(submitter_token),
            )
        idea_id = create_resp.json()["id"]
        list_resp = client.get(
            f"/ideas/{idea_id}/attachments", headers=_auth_headers(admin_token)
        )
        attachment_id = list_resp.json()[0]["id"]

        with patch("app.config.settings.file_storage_path", str(tmp_path)):
            dl_resp = client.get(
                f"/attachments/{attachment_id}/download",
                headers=_auth_headers(admin_token),
            )
        assert dl_resp.status_code == 200
