"""add password reset otp

Revision ID: cc4b5a2277cb
Revises: 1463a75dcecd
Create Date: 2026-12-10 12:43:01.785606

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'cc4b5a2277cb'
down_revision: Union[str, Sequence[str], None] = '1463a75dcecd'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "password_reset_otps",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("otp_hash", sa.String(length=255), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("attempts", sa.Integer(), nullable=False),
        sa.Column("is_used", sa.Boolean(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_password_reset_otps_id"),
        "password_reset_otps",
        ["id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_password_reset_otps_user_id"),
        "password_reset_otps",
        ["user_id"],
        unique=False,
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(
        op.f("ix_password_reset_otps_user_id"),
        table_name="password_reset_otps",
    )
    op.drop_index(
        op.f("ix_password_reset_otps_id"),
        table_name="password_reset_otps",
    )
    op.drop_table("password_reset_otps")
