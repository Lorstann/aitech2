from datetime import datetime

from pydantic import BaseModel


class AttachmentResponse(BaseModel):
    id: int
    display_filename: str
    mime_type: str
    file_size_bytes: int
    uploaded_at: datetime

    model_config = {"from_attributes": True}
