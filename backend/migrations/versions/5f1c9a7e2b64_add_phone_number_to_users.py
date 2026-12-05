"""Add phone number to users.

Revision ID: 5f1c9a7e2b64
Revises: ad081a39186d
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "5f1c9a7e2b64"
down_revision: Union[str, Sequence[str], None] = "ad081a39186d"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("phone_number", sa.String(length=20), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("users", "phone_number")
