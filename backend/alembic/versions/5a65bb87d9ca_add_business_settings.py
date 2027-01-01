"""add business settings

Revision ID: 5a65bb87d9ca
Revises: dac71f1c1f85
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "5a65bb87d9ca"
down_revision: Union[str, Sequence[str], None] = "dac71f1c1f85"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add new columns as nullable first
    op.add_column(
        "business_settings",
        sa.Column("business_name", sa.String(length=150), nullable=True),
    )

    op.add_column(
        "business_settings",
        sa.Column("phone", sa.String(length=20), nullable=True),
    )

    op.add_column(
        "business_settings",
        sa.Column("email", sa.String(length=255), nullable=True),
    )

    op.add_column(
        "business_settings",
        sa.Column("address", sa.Text(), nullable=True),
    )

    op.add_column(
        "business_settings",
        sa.Column("gstin", sa.String(length=20), nullable=True),
    )

    op.add_column(
        "business_settings",
        sa.Column("logo_path", sa.String(length=500), nullable=True),
    )

    # Give existing rows a valid business name
    op.execute(
        """
        UPDATE business_settings
        SET business_name = 'YOUR SHOP'
        WHERE business_name IS NULL
        """
    )

    # business_name is required
    op.alter_column(
        "business_settings",
        "business_name",
        existing_type=sa.String(length=150),
        nullable=False,
    )


def downgrade() -> None:
    op.drop_column("business_settings", "logo_path")
    op.drop_column("business_settings", "gstin")
    op.drop_column("business_settings", "address")
    op.drop_column("business_settings", "email")
    op.drop_column("business_settings", "phone")
    op.drop_column("business_settings", "business_name")