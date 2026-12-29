from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: str
    content: str
    created_at: datetime


class ChatSessionCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field("New Chat", min_length=1, max_length=255)


class ChatSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    created_at: datetime
    updated_at: datetime | None = None


class ChatSessionDetail(ChatSessionResponse):
    messages: list[ChatMessageResponse]


class ChatRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    message: str = Field(..., min_length=1, max_length=4000)


class ChatReply(BaseModel):
    """The coach's answer, plus the session because the first message names it."""

    message: ChatMessageResponse
    session: ChatSessionResponse
    data_changed: bool = Field(False, description="True if a meal or the profile was modified")
