from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Intervention, User
from ..schemas import InterventionOut, RespondIn
from ..security import get_current_user
from ..services import behavior

router = APIRouter(prefix="/api", tags=["interventions & insights"])


@router.get("/interventions", response_model=list[InterventionOut])
def list_interventions(status: str | None = Query(None, pattern="^(pending|responded)$"), limit: int = Query(100, le=500),
                       user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = select(Intervention).where(Intervention.user_id == user.id)
    if status == "pending":
        q = q.where(Intervention.user_response.is_(None))
    elif status == "responded":
        q = q.where(Intervention.user_response.is_not(None))
    return db.scalars(q.order_by(Intervention.created_at.desc()).limit(limit)).all()


@router.post("/interventions/{intervention_id}/respond", response_model=InterventionOut)
def respond(intervention_id: int, body: RespondIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    item = db.get(Intervention, intervention_id)
    if not item or item.user_id != user.id:
        raise HTTPException(404, "Intervention not found")
    item.user_response = body.response
    item.acknowledged = True
    item.responded_at = datetime.now(timezone.utc)
    db.commit()
    return item


@router.get("/insights")
def insights(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return behavior.insights(db, user)
