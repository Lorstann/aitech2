"""drop_unique_attachments_idea_id

Revision ID: c219b930bd67
Revises: f8c86cdc7377
Create Date: 2026-05-15 09:18:22.086330

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c219b930bd67'
down_revision: Union[str, None] = 'f8c86cdc7377'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # US-021: SQLite does not support DROP CONSTRAINT inline, so we rebuild the
    # table without the UNIQUE (idea_id) constraint and add a plain index.
    op.execute("""
        CREATE TABLE _attachments_new (
            id INTEGER NOT NULL,
            idea_id INTEGER NOT NULL,
            display_filename VARCHAR(100) NOT NULL,
            mime_type VARCHAR(127) NOT NULL,
            file_size_bytes INTEGER NOT NULL,
            storage_path VARCHAR(512) NOT NULL,
            uploaded_at DATETIME NOT NULL,
            PRIMARY KEY (id),
            FOREIGN KEY(idea_id) REFERENCES ideas (id)
        )
    """)
    op.execute(
        "INSERT INTO _attachments_new "
        "SELECT id, idea_id, display_filename, mime_type, file_size_bytes, "
        "storage_path, uploaded_at FROM attachments"
    )
    op.execute("DROP TABLE attachments")
    op.execute("ALTER TABLE _attachments_new RENAME TO attachments")
    op.execute("CREATE INDEX ix_attachments_idea_id ON attachments (idea_id)")


def downgrade() -> None:
    # Rebuild the table with the UNIQUE constraint restored.
    op.execute("DROP INDEX IF EXISTS ix_attachments_idea_id")
    op.execute("""
        CREATE TABLE _attachments_old (
            id INTEGER NOT NULL,
            idea_id INTEGER NOT NULL UNIQUE,
            display_filename VARCHAR(100) NOT NULL,
            mime_type VARCHAR(127) NOT NULL,
            file_size_bytes INTEGER NOT NULL,
            storage_path VARCHAR(512) NOT NULL,
            uploaded_at DATETIME NOT NULL,
            PRIMARY KEY (id),
            FOREIGN KEY(idea_id) REFERENCES ideas (id)
        )
    """)
    op.execute(
        "INSERT INTO _attachments_old "
        "SELECT id, idea_id, display_filename, mime_type, file_size_bytes, "
        "storage_path, uploaded_at FROM attachments"
    )
    op.execute("DROP TABLE attachments")
    op.execute("ALTER TABLE _attachments_old RENAME TO attachments")
