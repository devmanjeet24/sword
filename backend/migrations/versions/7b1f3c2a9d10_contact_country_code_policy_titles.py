"""contact default country code, policy default titles

Revision ID: 7b1f3c2a9d10
Revises: 544c6f9af01e
Create Date: 2026-12-21 12:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "7b1f3c2a9d10"
down_revision: Union[str, Sequence[str], None] = "544c6f9af01e"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "contact_settings",
        sa.Column("default_country_code", sa.String(length=6), nullable=False, server_default="91"),
    )
    # Only rows still carrying the old default title are renamed; custom titles are kept.
    op.execute("UPDATE policies SET title = 'Terms & Conditions' WHERE slug = 'terms' AND title = 'Terms'")


def downgrade() -> None:
    op.execute("UPDATE policies SET title = 'Terms' WHERE slug = 'terms' AND title = 'Terms & Conditions'")
    op.drop_column("contact_settings", "default_country_code")
