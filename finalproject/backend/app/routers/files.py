"""File routes — US-022: list and download attachments.

Deprecated endpoints (POST /ideas/{id}/attachment, GET /ideas/{id}/attachment)
have been removed.  Attachments are now submitted together with the idea via
multipart POST /ideas (see routers/ideas.py).
"""
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.deps import get_current_user
from app.models.attachment import Attachment
from app.models.idea import Idea
from app.models.user import User
from app.schemas.attachment import AttachmentListItem

router = APIRouter()


@router.get("/ideas/{idea_id}/attachments", response_model=list[AttachmentListItem])
def list_attachments(
    idea_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Attachment]:
    """US-022 AC-1: return all attachments for an idea, ordered by upload time."""
    idea = db.get(Idea, idea_id)
    if not idea:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Idea not found")
    if current_user.role == "submitter" and idea.submitter_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your idea")

    return list(
        db.scalars(
            select(Attachment)
            .where(Attachment.idea_id == idea_id)
            .order_by(Attachment.uploaded_at.asc())
        ).all()
    )


@router.get("/attachments/{attachment_id}/download")
def download_attachment(
    attachment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> FileResponse:
    """US-022 AC-2/AC-3/AC-4: stream an attachment file with ownership check."""
    attachment = db.get(Attachment, attachment_id)
    if not attachment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Attachment not found"
        )

    idea = db.get(Idea, attachment.idea_id)
    if not idea:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Idea not found")

    # Submitters may only access their own ideas' attachments (AC-3)
    if current_user.role == "submitter" and idea.submitter_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your idea")

    full_path = Path(settings.file_storage_path) / attachment.storage_path

    # Stale-file guard: return 404 instead of crashing (AC-4)
    if not full_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found on disk",
        )

    return FileResponse(
        path=str(full_path),
        filename=attachment.display_filename,
        media_type=attachment.mime_type,
        headers={
            "Content-Disposition": f'attachment; filename="{attachment.display_filename}"'
        },
    )
