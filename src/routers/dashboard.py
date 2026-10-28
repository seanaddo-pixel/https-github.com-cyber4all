from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Intervention, PostureAssessment, ThreatScan, User
from ..schemas import InterventionOut, ScanOut
from ..security import get_current_user
from ..services import behavior
from ..services.common import clamp

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("")
def dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    since = datetime.now(timezone.utc) - timedelta(days=30)
    scans = db.scalars(select(ThreatScan).where(ThreatScan.user_id == user.id, ThreatScan.created_at >= since)
                       .order_by(ThreatScan.created_at.desc())).all()
    assessments = db.scalars(select(PostureAssessment).where(PostureAssessment.user_id == user.id)
                             .order_by(PostureAssessment.created_at.desc()).limit(10)).all()
    recent_interventions = db.scalars(select(Intervention).where(Intervention.user_id == user.id)
                                      .order_by(Intervention.created_at.desc()).limit(5)).all()
    stats = behavior.response_stats(db, user, days=30)
    latest = assessments[0] if assessments else None
    behavior_score = behavior.safety_behavior_score(stats, scans)

    # Overall risk combines posture (50%), recent exposure (25%) and behaviour (25%).
    posture_risk = 100 - latest.score if latest else 50
    exposure_risk = sum(s.risk_score for s in scans[:20]) / min(len(scans), 20) if scans else 20
    overall_risk = clamp(posture_risk * 0.5 + exposure_risk * 0.25 + (100 - behavior_score) * 0.25)

    return {
        "overall_risk": overall_risk,
        "overall_level": "low" if overall_risk < 30 else "moderate" if overall_risk < 50 else "high" if overall_risk < 70 else "critical",
        "posture": {"score": latest.score, "risk_level": latest.risk_level, "category_scores": latest.category_scores,
                    "assessed_at": latest.created_at} if latest else None,
        "posture_history": [{"date": a.created_at, "score": a.score} for a in reversed(assessments)],
        "behavior_score": behavior_score,
        "totals": {
            "scans": len(scans),
            "threats_detected": sum(s.verdict != "safe" for s in scans),
            "dangerous": sum(s.verdict == "dangerous" for s in scans),
            "interventions": stats["total"],
            "pending_interventions": stats["pending"],
        },
        "verdicts": {v: sum(s.verdict == v for s in scans) for v in ("safe", "suspicious", "dangerous")},
        "scans_by_type": {t: sum(s.scan_type == t for s in scans) for t in ("url", "email", "password", "download", "wifi")},
        "recent_scans": [ScanOut.model_validate(s) for s in scans[:6]],
        "recent_interventions": [InterventionOut.model_validate(i) for i in recent_interventions],
        "recommendations": (latest.recommendations[:4] if latest else [
            {"priority": "high", "category": "Getting started", "text": "Take the Security Posture Assessment to get personalised recommendations."}]),
    }
