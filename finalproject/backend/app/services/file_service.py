"""File service: MIME validation, size enforcement, secure storage."""

import re
import uuid
from pathlib import Path

import filetype
from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.config import settings
from app.models.attachment import Attachment

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
ALLOWED_MIME_TYPES = frozenset(
    [
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "text/plain",
        "text/csv",
        "application/zip",
    ]
)

_SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]")


def _sanitise_filename(name: str) -> str:
    sanitised = _SAFE_FILENAME_RE.sub("_", name)
    return sanitised[:100] if len(sanitised) > 100 else sanitised


async def validate_and_store(
    idea_id: int, upload: UploadFile, db: Session
) -> Attachment:
    # Read first 512 bytes for magic-byte detection, then read the rest
    header = await upload.read(512)
    rest = await upload.read()
    file_bytes = header + rest

    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"File exceeds 10 MB limit (got {len(file_bytes)} bytes)",
        )

    # Magic-byte MIME detection (no relying on Content-Type header)
    detected = filetype.guess(header)
    if detected is None or detected.mime not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                "File type not allowed. Permitted types: "
                "images, PDF, Office documents, text, CSV, ZIP"
            ),
        )

    # Check for duplicate attachment on same idea (enforced by DB UNIQUE too, but fail cleanly)
    existing = db.query(Attachment).filter(Attachment.idea_id == idea_id).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This idea already has an attachment. Only one file per idea is allowed.",
        )

    original_filename = upload.filename or "upload"
    sanitised = _sanitise_filename(original_filename)
    storage_filename = f"{uuid.uuid4()}-{sanitised}"

    storage_dir = Path(settings.file_storage_path) / str(idea_id)
    storage_dir.mkdir(parents=True, exist_ok=True)

    storage_path = storage_dir / storage_filename
    storage_path.write_bytes(file_bytes)

    attachment = Attachment(
        idea_id=idea_id,
        display_filename=original_filename[:100],
        mime_type=detected.mime,
        file_size_bytes=len(file_bytes),
        storage_path=str(Path(str(idea_id)) / storage_filename),  # relative path
    )
    db.add(attachment)
    db.commit()
    db.refresh(attachment)
    return attachment
