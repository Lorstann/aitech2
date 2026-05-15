from sqlalchemy import JSON, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class PipelineStage(Base):
    __tablename__ = "pipeline_stages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, unique=True)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    # JSON list of {"outcome": str, "is_rejection": bool}
    valid_outcomes: Mapped[list] = mapped_column(JSON, nullable=False)
    # Status value the idea enters after successfully passing this stage
    advances_to_status: Mapped[str] = mapped_column(String(30), nullable=False)
