"""add image URL to categories

Revision ID: c4d2e8a1b7f0
Revises: 897e71931947
Create Date: 2026-12-07

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c4d2e8a1b7f0"
down_revision: Union[str, Sequence[str], None] = "897e71931947"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "categories",
        sa.Column("image_url", sa.String(length=500), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("categories", "image_url")
