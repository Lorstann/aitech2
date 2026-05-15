"""File service: MIME validation, size enforcement, secure storage (US-021/US-022).

Phase 3 — multi-file attachments:
  * validate_all()  — reads and validates all UploadFile objects; raises HTTPException
                       on the first invalid file; NO disk or DB writes.
  * store_all()     — writes validated bytes to disk and inserts Attachment rows in DB.
"""

import re
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import NamedTuple

import filetype
from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.config import settings
from app.models.attachment import Attachment

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB per file
MAX_FILES_PER_IDEA = 5

# Narrowed to PNG, JPG, PDF, DOCX only (US-021 FR-009)
ALLOWED_MIME_TYPES = frozenset(
    [
        "image/jpeg",
        "image/png",
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ]
)

_SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]")


class _ValidatedFile(NamedTuple):
    """Internal container for a validated, in-memory file."""

    file_bytes: bytes
    display_filename: str
    mime_type: str
    file_size_bytes: int


def _sanitise_filename(name: str) -> str:
    sanitised = _SAFE_FILENAME_RE.sub("_", name)
    return sanitised[:100] if len(sanitised) > 100 else sanitised


async def validate_all(uploads: list[UploadFile]) -> list[_ValidatedFile]:
    """Validate every upload: size, MIME type (magic bytes).  Raises HTTPException on failure.

    Called BEFORE the idea is created, so validation failures never produce orphaned ideas.
    US-021 AC-7.
    """
    if len(uploads) > MAX_FILES_PER_IDEA:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Maximum {MAX_FILES_PER_IDEA} files allowed (got {len(uploads)})",
        )

    validated: list[_ValidatedFile] = []
    for upload in uploads:
        # Read all bytes in one pass (first 512 for MIME detection, rest for storage)
        header = await upload.read(512)
        rest = await upload.read()
        file_bytes = header + rest

        if len(file_bytes) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    f"File '{upload.filename}' exceeds 10 MB limit "
                    f"(got {len(file_bytes)} bytes)"
                ),
            )

        # Magic-byte MIME detection — ignores the client-supplied Content-Type
        detected = filetype.guess(header)
        if detected is None or detected.mime not in ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    f"File '{upload.filename}' has an unsupported type. "
                    "Permitted types: PNG, JPG, PDF, DOCX"
                ),
            )

        display_filename = _sanitise_filename(upload.filename or "upload")
        validated.append(
            _ValidatedFile(
                file_bytes=file_bytes,
                display_filename=display_filename,
                mime_type=detected.mime,
                file_size_bytes=len(file_bytes),
            )
        )

    return validated


def store_all(idea_id: int, validated: list[_ValidatedFile], db: Session) -> list[Attachment]:
    """Write validated bytes to disk and create Attachment rows.  US-021 AC-6."""
    attachments: list[Attachment] = []
    storage_base = Path(settings.file_storage_path)

    for vf in validated:
        storage_filename = f"{uuid.uuid4()}-{vf.display_filename}"
        storage_dir = storage_base / str(idea_id)
        storage_dir.mkdir(parents=True, exist_ok=True)
        file_path = storage_dir / storage_filename
        file_path.write_bytes(vf.file_bytes)

        attachment = Attachment(
            idea_id=idea_id,
            display_filename=vf.display_filename,
            mime_type=vf.mime_type,
            file_size_bytes=vf.file_size_bytes,
            storage_path=str(Path(str(idea_id)) / storage_filename),  # relative path
        )
        db.add(attachment)
        attachments.append(attachment)

    db.commit()
    for a in attachments:
        db.refresh(a)
    return attachments


def delete_attachments(attachment_ids: list[int], db: Session) -> None:
    """Delete attachment files from disk and remove DB rows.

    Silently ignores missing files on disk (idempotent).
    Called AFTER the owning DB operation succeeds to prevent orphaned disk state.
    """
    storage_base = Path(settings.file_storage_path)
    for att_id in attachment_ids:
        attachment = db.get(Attachment, att_id)
        if attachment is None:
            continue
        file_path = storage_base / attachment.storage_path
        try:
            file_path.unlink()
        except FileNotFoundError:
            pass
        db.delete(attachment)
    db.commit()
