from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import ThreatScan, User
from ..schemas import AnalysisOut, DownloadIn, EmailIn, InterventionOut, PasswordIn, ScanOut, UrlIn, WifiIn
from ..security import get_current_user
from ..services import ai
from ..services.common import clamp, verdict_for
from ..services.context_checks import analyze_download, analyze_wifi
from ..services.interventions import maybe_intervene
from ..services.password import analyze_password
from ..services.phishing import analyze_email
from ..services.threat_intel import virustotal_url_report
from ..services.url_analyzer import analyze_url

router = APIRouter(prefix="/api/analyze", tags=["threat analysis"])


def _record(db: Session, user: User, scan_type: str, target: str, result: dict, context: dict | None = None,
            explain: bool = True) -> AnalysisOut:
    scan = ThreatScan(user_id=user.id, scan_type=scan_type, target=target[:2000], risk_score=result["risk_score"],
                      verdict=result.get("verdict") or verdict_for(result["risk_score"]), details=result)
    db.add(scan)
    db.flush()
    intervention = maybe_intervene(db, user, scan, result, context)
    db.commit()
    summary = ai.explain_scan(scan_type, target, result) if explain else None
    return AnalysisOut(scan=ScanOut.model_validate(scan), result=result, ai_summary=summary,
                       intervention=InterventionOut.model_validate(intervention) if intervention else None)


@router.post("/url", response_model=AnalysisOut)
def url(body: UrlIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    result = analyze_url(body.url)
    vt = virustotal_url_report(result["normalized_url"])
    if vt:
        result["virustotal"] = vt
        if vt.get("found") and (vt["malicious"] or vt["suspicious"]):
            weight = min(60, vt["malicious"] * 15 + vt["suspicious"] * 5)
            result["findings"].insert(0, {"weight": weight, "title": "Flagged by threat intelligence",
                                          "detail": f"{vt['malicious']} engines marked malicious, {vt['suspicious']} suspicious (VirusTotal)."})
            result["risk_score"] = clamp(result["risk_score"] + weight)
            result["verdict"] = verdict_for(result["risk_score"])
    return _record(db, user, "url", body.url, result, {"activity": "opening a link"})


@router.post("/email", response_model=AnalysisOut)
def email(body: EmailIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    result = analyze_email(body.sender, body.subject, body.body)
    target = f"From: {body.sender}\nSubject: {body.subject}".strip()
    return _record(db, user, "email", target, result, {"activity": "reading an email"})


@router.post("/password", response_model=AnalysisOut)
def password(body: PasswordIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    result = analyze_password(body.password, body.check_breaches)
    return _record(db, user, "password", f"Password ({len(body.password)} characters)", result, {"activity": "creating a password"}, explain=False)


@router.post("/download", response_model=AnalysisOut)
def download(body: DownloadIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    result = analyze_download(body.filename, body.source_url, body.source_type)
    return _record(db, user, "download", body.filename, result, {"activity": "downloading a file", "source_type": body.source_type})


@router.post("/wifi", response_model=AnalysisOut)
def wifi(body: WifiIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    result = analyze_wifi(body.ssid, body.security, body.network_type, body.activity, body.vpn)
    return _record(db, user, "wifi", body.ssid, result, {"activity": body.activity, "network_type": body.network_type, "vpn": body.vpn})


@router.get("/history", response_model=list[ScanOut])
def history(scan_type: str | None = Query(None), limit: int = Query(50, le=200),
            user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = select(ThreatScan).where(ThreatScan.user_id == user.id)
    if scan_type:
        q = q.where(ThreatScan.scan_type == scan_type)
    return db.scalars(q.order_by(ThreatScan.created_at.desc()).limit(limit)).all()
