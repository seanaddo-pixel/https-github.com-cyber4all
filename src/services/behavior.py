"""Behavioral Learning Module: learns from a user's scans and responses to interventions."""
from collections import Counter
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..models import Intervention, PostureAssessment, ThreatScan, User


def latest_assessment(db: Session, user: User) -> PostureAssessment | None:
    return db.scalar(select(PostureAssessment).where(PostureAssessment.user_id == user.id)
                     .order_by(PostureAssessment.created_at.desc()).limit(1))


def response_stats(db: Session, user: User, days: int = 90) -> dict:
    since = datetime.now(timezone.utc) - timedelta(days=days)
    rows = db.scalars(select(Intervention.user_response).where(
        Intervention.user_id == user.id, Intervention.created_at >= since)).all()
    counts = Counter(r or "pending" for r in rows)
    responded = counts["followed"] + counts["proceeded"] + counts["dismissed"]
    return {
        "total": len(rows),
        "followed": counts["followed"],
        "proceeded": counts["proceeded"],
        "dismissed": counts["dismissed"],
        "pending": counts["pending"],
        "compliance_rate": round(counts["followed"] / responded * 100) if responded else None,
        "risk_acceptance_rate": round(counts["proceeded"] / responded * 100) if responded else None,
    }


def adaptive_profile(db: Session, user: User) -> dict:
    """How sensitive the intervention engine should be for this user.

    Users with weaker posture, or who frequently ignore warnings, get interventions at a lower risk
    threshold and with firmer messaging.
    """
    assessment = latest_assessment(db, user)
    stats = response_stats(db, user)
    threshold = 30
    tone = "standard"
    if assessment and assessment.risk_level in ("high", "critical"):
        threshold -= 10
    if (stats["risk_acceptance_rate"] or 0) >= 50 and stats["followed"] + stats["proceeded"] >= 3:
        threshold -= 5
        tone = "firm"
    elif (stats["compliance_rate"] or 0) >= 80 and stats["followed"] >= 5:
        tone = "brief"
    return {
        "threshold": max(15, threshold),
        "tone": tone,
        "posture_score": assessment.score if assessment else None,
        "risk_level": assessment.risk_level if assessment else None,
        "answers": assessment.answers if assessment else {},
        "response_stats": stats,
    }


def safety_behavior_score(stats: dict, scans: list[ThreatScan]) -> int:
    """0-100: how safely the user behaves (higher is better)."""
    score = 70.0
    if stats["compliance_rate"] is not None:
        score = 40 + stats["compliance_rate"] * 0.6
    score -= min(20, (stats["risk_acceptance_rate"] or 0) * 0.3)
    score += min(10, len(scans) * 0.5)  # proactive checking is a good habit
    return int(max(0, min(100, round(score))))


def insights(db: Session, user: User) -> dict:
    now = datetime.now(timezone.utc)
    since = now - timedelta(days=30)
    scans = db.scalars(select(ThreatScan).where(ThreatScan.user_id == user.id, ThreatScan.created_at >= since)).all()
    stats = response_stats(db, user)
    profile = adaptive_profile(db, user)

    by_type: dict[str, dict] = {}
    finding_counter: Counter = Counter()
    daily: dict[str, dict] = {(since + timedelta(days=i + 1)).date().isoformat(): {"scans": 0, "threats": 0} for i in range(30)}
    for s in scans:
        t = by_type.setdefault(s.scan_type, {"total": 0, "risky": 0, "avg_risk": 0})
        t["total"] += 1
        t["avg_risk"] += s.risk_score
        if s.verdict != "safe":
            t["risky"] += 1
            for f in (s.details or {}).get("findings", []) or []:
                if isinstance(f, dict) and f.get("title"):
                    finding_counter[f["title"].split(":")[0].split("(")[0].strip()] += 1
            for issue in (s.details or {}).get("issues", []) or []:
                finding_counter[issue.split(" (")[0]] += 1
        day = s.created_at.date().isoformat() if s.created_at else None
        if day in daily:
            daily[day]["scans"] += 1
            daily[day]["threats"] += s.verdict != "safe"
    for t in by_type.values():
        t["avg_risk"] = round(t["avg_risk"] / t["total"])

    observations = []
    if profile["posture_score"] is None:
        observations.append("Complete the Security Posture Assessment so Cyber4All can personalise its guidance.")
    if stats["risk_acceptance_rate"] and stats["risk_acceptance_rate"] >= 40:
        observations.append(f"You proceeded despite {stats['risk_acceptance_rate']}% of warnings. Interventions have been made more sensitive for you.")
    if stats["compliance_rate"] and stats["compliance_rate"] >= 80:
        observations.append(f"Great habit: you followed {stats['compliance_rate']}% of safety recommendations.")
    for scan_type, t in by_type.items():
        if t["total"] >= 3 and t["risky"] / t["total"] >= 0.5:
            observations.append(f"{round(t['risky'] / t['total'] * 100)}% of the {scan_type} items you checked were risky - stay alert in this area.")
    if by_type.get("password", {}).get("risky", 0) >= 2:
        observations.append("Several weak passwords detected. A password manager would eliminate this risk.")
    if not scans:
        observations.append("No checks in the last 30 days. Analyse links, emails and downloads before you trust them.")

    return {
        "safety_behavior_score": safety_behavior_score(stats, scans),
        "adaptive_threshold": profile["threshold"],
        "intervention_tone": profile["tone"],
        "response_stats": stats,
        "scans_by_type": by_type,
        "top_threat_patterns": [{"pattern": k, "count": v} for k, v in finding_counter.most_common(6)],
        "activity": [{"date": d, **v} for d, v in daily.items()],
        "observations": observations,
    }
