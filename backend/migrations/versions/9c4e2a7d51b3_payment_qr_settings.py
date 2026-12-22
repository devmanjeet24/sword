"""payment QR settings (QR image, UPI id, note) on store_settings

Revision ID: 9c4e2a7d51b3
Revises: 7b1f3c2a9d10
Create Date: 2026-12-21 18:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "9c4e2a7d51b3"
down_revision: Union[str, Sequence[str], None] = "7b1f3c2a9d10"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("store_settings", sa.Column("payment_qr_url", sa.String(length=500), nullable=False, server_default=""))
    op.add_column("store_settings", sa.Column("payment_upi_id", sa.String(length=100), nullable=False, server_default=""))
    op.add_column("store_settings", sa.Column("payment_note", sa.String(length=500), nullable=False, server_default=""))


def downgrade() -> None:
    op.drop_column("store_settings", "payment_note")
    op.drop_column("store_settings", "payment_upi_id")
    op.drop_column("store_settings", "payment_qr_url")
