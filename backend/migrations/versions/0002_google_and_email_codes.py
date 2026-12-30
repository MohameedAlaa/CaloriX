"""Google sign-in and emailed codes

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-30 12:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | Sequence[str] | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("users") as users:
        users.add_column(sa.Column("google_id", sa.String(length=255), nullable=True))
        users.add_column(
            sa.Column("email_verified", sa.Boolean(), server_default=sa.false(), nullable=False)
        )
        users.alter_column("hashed_password", existing_type=sa.String(length=255), nullable=True)
        users.create_index(op.f("ix_users_google_id"), ["google_id"], unique=True)

    op.create_table(
        "email_challenges",
        sa.Column("id", sa.String(length=43), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("purpose", sa.String(length=20), nullable=False),
        sa.Column("code_hash", sa.String(length=64), nullable=False),
        sa.Column("attempts", sa.Integer(), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()" if _is_postgres() else "CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column("username", sa.String(length=100), nullable=True),
        sa.Column("hashed_password", sa.String(length=255), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_email_challenges_expires_at"), "email_challenges", ["expires_at"])

    # Keep the table out of Supabase's public REST API, as in 0001.
    if _is_postgres():
        op.execute("ALTER TABLE email_challenges ENABLE ROW LEVEL SECURITY")


def _is_postgres() -> bool:
    return op.get_bind().dialect.name == "postgresql"


def downgrade() -> None:
    op.drop_index(op.f("ix_email_challenges_expires_at"), table_name="email_challenges")
    op.drop_table("email_challenges")
    # Accounts without a password have no way to sign in on the old version.
    op.execute("UPDATE users SET hashed_password = '' WHERE hashed_password IS NULL")
    with op.batch_alter_table("users") as users:
        users.drop_index(op.f("ix_users_google_id"))
        users.alter_column("hashed_password", existing_type=sa.String(length=255), nullable=False)
        users.drop_column("email_verified")
        users.drop_column("google_id")
