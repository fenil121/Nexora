
"""add product attributes

Revision ID: ad48db0101b7
Revises: 85c35b7961fe
Create Date: 2026-12-14 17:25:08.297759
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'ad48db0101b7'
down_revision: Union[str, Sequence[str], None] = '85c35b7961fe'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add product attributes
    op.add_column(
        'products',
        sa.Column('material', sa.String(length=100), nullable=True)
    )

    op.add_column(
        'products',
        sa.Column('color', sa.String(length=100), nullable=True)
    )

    op.add_column(
        'products',
        sa.Column('style', sa.String(length=100), nullable=True)
    )

    op.add_column(
        'products',
        sa.Column('gender', sa.String(length=50), nullable=True)
    )

    # Sizes column already exists in the database.
    # Only ensure existing NULL values are converted to empty lists.
    op.execute("""
        UPDATE products
        SET sizes = '[]'::json
        WHERE sizes IS NULL
    """)

    op.alter_column(
        'products',
        'sizes',
        existing_type=sa.JSON(),
        nullable=False
    )


def downgrade() -> None:
    op.drop_column('products', 'gender')
    op.drop_column('products', 'style')
    op.drop_column('products', 'color')
    op.drop_column('products', 'material')
