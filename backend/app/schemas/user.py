import re
from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

_USERNAME = re.compile(r"^[\w][\w .\-]*$")


NewPassword = Annotated[str, Field(min_length=8, max_length=128)]


# ── Request schemas ──────────────────────────────────────────────────
class _EmailModel(BaseModel):
    email: EmailStr

    @field_validator("email")
    @classmethod
    def _lowercase_email(cls, value: str) -> str:
        # "Me@x.com" and "me@x.com" are the same mailbox.
        return value.lower()


class UserCreate(_EmailModel):
    username: str = Field(..., min_length=3, max_length=100)
    password: NewPassword

    @field_validator("username", mode="before")
    @classmethod
    def _clean_username(cls, value):
        return " ".join(value.split()) if isinstance(value, str) else value

    @field_validator("username")
    @classmethod
    def _valid_username(cls, value: str) -> str:
        if not _USERNAME.match(value):
            raise ValueError("may only contain letters, numbers, spaces, '.', '-' and '_'")
        return value


class UserLogin(_EmailModel):
    password: str = Field(..., max_length=128)


class PasswordChange(BaseModel):
    current_password: str = Field(..., max_length=128)
    new_password: NewPassword


class AccountDeletion(BaseModel):
    password: str = Field(..., max_length=128)


class RefreshRequest(BaseModel):
    refresh_token: str


# ── Response schemas ─────────────────────────────────────────────────
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    username: str
    is_active: bool
    created_at: datetime


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
