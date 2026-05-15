from datetime import datetime

from pydantic import BaseModel, computed_field


class AttachmentResponse(BaseModel):
    """Legacy single-attachment response (kept for IdeaDetailResponse backward compat)."""

    id: int
    display_filename: str
    mime_type: str
    file_size_bytes: int
    uploaded_at: datetime

    model_config = {"from_attributes": True}


class AttachmentListItem(BaseModel):
    """US-022: per-attachment entry returned by GET /ideas/{id}/attachments."""

    id: int
    idea_id: int
    display_filename: str
    mime_type: str
    file_size_bytes: int
    uploaded_at: datetime

    @computed_field  # type: ignore[misc]
    @property
    def download_url(self) -> str:
        return f"/attachments/{self.id}/download"

    model_config = {"from_attributes": True}
