from datetime import datetime

from sqlalchemy import DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database.session import Base


class EmailChallenge(Base):
    """A code that was emailed and not used yet.

    The id is a random token only the browser that asked for the code knows,
    and a code only works together with it. Someone who starts a sign-up with
    another person's address therefore gains nothing when that person enters
    a code of their own.
    """

    __tablename__ = "email_challenges"

    id: Mapped[str] = mapped_column(String(43), primary_key=True)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    purpose: Mapped[str] = mapped_column(String(20), nullable=False)
    # Empty when the address has no account: nothing was sent, nothing matches.
    code_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    attempts: Mapped[int] = mapped_column(default=0)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    # The account to create once a sign-up is confirmed.
    username: Mapped[str | None] = mapped_column(String(100))
    hashed_password: Mapped[str | None] = mapped_column(String(255))
