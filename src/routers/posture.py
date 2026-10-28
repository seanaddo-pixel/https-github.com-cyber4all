from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import PostureAssessment, User
from ..schemas import AssessmentIn, AssessmentOut
from ..security import get_current_user
from ..services.posture import QUESTIONS, public_questions, score_assessment

router = APIRouter(prefix="/api/posture", tags=["posture"])


@router.get("/questions")
def questions():
    return public_questions()


@router.post("/assessments", response_model=AssessmentOut)
def submit(body: AssessmentIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    valid = {q["id"]: {v for v, _, _ in q["options"]} for q in QUESTIONS}
    missing = [qid for qid, opts in valid.items() if body.answers.get(qid) not in opts]
    if missing:
        raise HTTPException(422, f"Please answer all questions (missing: {', '.join(missing)})")
    result = score_assessment(body.answers)
    assessment = PostureAssessment(user_id=user.id, answers={k: body.answers[k] for k in valid}, **result)
    db.add(assessment)
    db.commit()
    return assessment


@router.get("/assessments", response_model=list[AssessmentOut])
def history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(PostureAssessment).where(PostureAssessment.user_id == user.id)
                      .order_by(PostureAssessment.created_at.desc()).limit(50)).all()


@router.get("/latest", response_model=AssessmentOut | None)
def latest(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalar(select(PostureAssessment).where(PostureAssessment.user_id == user.id)
                     .order_by(PostureAssessment.created_at.desc()).limit(1))
