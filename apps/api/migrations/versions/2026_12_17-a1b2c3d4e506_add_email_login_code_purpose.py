"""add email_login_code purpose to account_tokens

Revision ID: a1b2c3d4e506
Revises: f9ad28a2c033
Create Date: 2026-12-17 11:45:00.000000

"""
from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "a1b2c3d4e506"
down_revision: str | Sequence[str] | None = "f9ad28a2c033"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute(
        "ALTER TABLE app_auth.account_tokens "
        "DROP CONSTRAINT IF EXISTS ck_account_tokens_purpose_valid"
    )
    op.execute(
        "ALTER TABLE app_auth.account_tokens "
        "ADD CONSTRAINT ck_account_tokens_purpose_valid "
        "CHECK (purpose IN ('password_reset', 'email_verification', 'email_login_code'))"
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.execute(
        "ALTER TABLE app_auth.account_tokens "
        "DROP CONSTRAINT IF EXISTS ck_account_tokens_purpose_valid"
    )
    op.execute(
        "ALTER TABLE app_auth.account_tokens "
        "ADD CONSTRAINT ck_account_tokens_purpose_valid "
        "CHECK (purpose IN ('password_reset', 'email_verification'))"
    )
