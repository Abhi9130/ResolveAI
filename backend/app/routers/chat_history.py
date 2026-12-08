from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import ChatHistory, User
from app.routers.auth import get_current_user

router = APIRouter()


class ChatHistoryCreate(BaseModel):
    question: str
    answer: str


@router.post("/")
def save_chat(
    data: ChatHistoryCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    chat = ChatHistory(
        question=data.question,
        answer=data.answer,
        user_id=user.id
    )
    db.add(chat)
    db.commit()
    db.refresh(chat)

    return {"success": True, "chat": {
        "id": chat.id,
        "question": chat.question,
        "answer": chat.answer
    }}


@router.get("/")
def get_chat_history(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    chats = (
        db.query(ChatHistory)
        .filter(ChatHistory.user_id == user.id)
        .order_by(ChatHistory.created_at.desc())
        .limit(50)
        .all()
    )

    return [
        {
            "id": chat.id,
            "question": chat.question,
            "answer": chat.answer,
            "created_at": chat.created_at.isoformat()
        }
        for chat in chats
    ]
