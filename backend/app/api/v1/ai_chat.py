from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_ai_user, get_client_today, get_current_user
from app.database.session import get_db
from app.models.chat import ChatSession
from app.models.user import User
from app.schemas.chat import (
    ChatReply,
    ChatRequest,
    ChatSessionCreate,
    ChatSessionDetail,
    ChatSessionResponse,
)
from app.services.chat_service import ChatService

router = APIRouter()


def get_own_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ChatSession:
    session = ChatService.get_session(db, session_id, current_user.id)
    if session is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Chat not found")
    return session


@router.get("/sessions", response_model=list[ChatSessionResponse])
def get_sessions(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """List the user's chats, most recently used first."""
    return ChatService.get_sessions(db, current_user.id)


@router.post("/sessions", response_model=ChatSessionResponse, status_code=status.HTTP_201_CREATED)
def create_session(
    payload: ChatSessionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Start a new chat."""
    return ChatService.create_session(db, current_user.id, payload.title)


@router.get("/sessions/{session_id}", response_model=ChatSessionDetail)
def get_session(session: ChatSession = Depends(get_own_session)):
    """Get a chat with its messages."""
    return session


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_session(session: ChatSession = Depends(get_own_session), db: Session = Depends(get_db)):
    """Delete a chat and its messages."""
    ChatService.delete_session(db, session)


@router.put("/sessions/{session_id}/title", response_model=ChatSessionResponse)
def rename_session(
    payload: ChatSessionCreate,
    session: ChatSession = Depends(get_own_session),
    db: Session = Depends(get_db),
):
    """Rename a chat."""
    return ChatService.rename_session(db, session, payload.title)


@router.post(
    "/sessions/{session_id}/message",
    response_model=ChatReply,
    dependencies=[Depends(get_ai_user)],
)
def send_message(
    payload: ChatRequest,
    session: ChatSession = Depends(get_own_session),
    today: date = Depends(get_client_today),
    db: Session = Depends(get_db),
):
    """Send a message to the AI coach."""
    message, data_changed = ChatService.handle_message(db, session, payload.message, today)
    return {"message": message, "session": session, "data_changed": data_changed}
