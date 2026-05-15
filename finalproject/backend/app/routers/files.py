from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.deps import get_current_user, require_role
from app.models.attachment import Attachment
from app.models.idea import Idea
from app.models.user import User
from app.schemas.attachment import AttachmentResponse
from app.services import file_service

router = APIRouter()


@router.post(
    "/ideas/{idea_id}/attachment",
    response_model=AttachmentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_attachment(
    idea_id: int,
    file: UploadFile,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("submitter")),
) -> AttachmentResponse:
    # Verify idea belongs to this submitter
    idea = db.get(Idea, idea_id)
    if not idea:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Idea not found")
    if idea.submitter_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your idea")

    attachment = await file_service.validate_and_store(idea_id, file, db)
    return AttachmentResponse.model_validate(attachment)


@router.get("/ideas/{idea_id}/attachment")
def download_attachment(
    idea_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> FileResponse:
    # Verify access: submitter can only access own idea's attachment
    idea = db.get(Idea, idea_id)
    if not idea:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Idea not found")
    if current_user.role == "submitter" and idea.submitter_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your idea")

    attachment = db.scalar(select(Attachment).where(Attachment.idea_id == idea_id))
    if not attachment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No attachment found")

    full_path = Path(settings.file_storage_path) / attachment.storage_path
    return FileResponse(
        path=str(full_path),
        filename=attachment.display_filename,
        media_type=attachment.mime_type,
        headers={
            "Content-Disposition": f'attachment; filename="{attachment.display_filename}"'
        },
    )
