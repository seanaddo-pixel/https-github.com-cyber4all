from fastapi import APIRouter, Depends
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import ChatMessage, User
from ..schemas import ChatIn, ChatMessageOut
from ..security import get_current_user
from ..services import ai
from ..services.behavior import adaptive_profile

router = APIRouter(prefix="/api/chat", tags=["security assistant"])


def _history(db: Session, user: User, limit: int = 100) -> list[ChatMessage]:
    rows = db.scalars(select(ChatMessage).where(ChatMessage.user_id == user.id)
                      .order_by(ChatMessage.created_at.desc(), ChatMessage.id.desc()).limit(limit)).all()
    return list(reversed(rows))


@router.get("", response_model=list[ChatMessageOut])
def get_history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _history(db, user)


@router.get("/provider")
def get_provider():
    return {"provider": ai.provider()}


@router.post("", response_model=list[ChatMessageOut])
def send(body: ChatIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    msg = ChatMessage(user_id=user.id, role="user", content=body.message.strip())
    db.add(msg)
    db.flush()
    history = [{"role": m.role, "content": m.content} for m in _history(db, user, 12)]
    reply = ChatMessage(user_id=user.id, role="assistant", content=ai.chat(history, adaptive_profile(db, user)))
    db.add(reply)
    db.commit()
    return [msg, reply]


@router.delete("", status_code=204)
def clear(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.execute(delete(ChatMessage).where(ChatMessage.user_id == user.id))
    db.commit()
