"""Context-Aware Intervention Engine: decides when and how to warn the user at the moment of risk."""
from sqlalchemy.orm import Session

from ..models import Intervention, ThreatScan, User
from .behavior import adaptive_profile
from .common import severity_for
from .posture import weak_areas

TEMPLATES = {
    "url": {
        "kind": "suspicious_url",
        "title": "Suspicious URL warning",
        "message": "This link shows signs of phishing or malware ({top}).",
        "actions": ["Don't enter credentials or payment details on this site",
                    "Navigate to the organisation's site by typing its address yourself",
                    "Report the message that contained this link"],
    },
    "email": {
        "kind": "phishing_warning",
        "title": "Phishing warning",
        "message": "This message looks like a phishing attempt ({top}).",
        "actions": ["Don't click links, open attachments or reply",
                    "Verify with the sender through a known phone number or official app",
                    "Report it as phishing and delete it"],
    },
    "password": {
        "kind": "weak_password",
        "title": "Weak password alert",
        "message": "This password is {label} and could be cracked in {crack_time}.",
        "actions": ["Choose a longer passphrase (4+ random words or 14+ characters)",
                    "Use a password manager to generate a unique password",
                    "Never reuse this password on other accounts"],
    },
    "download": {
        "kind": "unsafe_download",
        "title": "Unsafe download notification",
        "message": "Opening '{filename}' could compromise your device ({top}).",
        "actions": ["Don't open or run the file",
                    "Scan it with your antivirus or VirusTotal first",
                    "Only download software from the official vendor or app store"],
    },
    "wifi": {
        "kind": "public_wifi",
        "title": "Public Wi-Fi advisory",
        "message": "The network '{ssid}' is not safe for what you're about to do ({top}).",
        "actions": ["Turn on a trusted VPN, or switch to mobile data",
                    "Postpone banking, shopping or work logins until you're on a trusted network",
                    "Turn off auto-join and file sharing for this network"],
    },
}

PERSONALISED = {
    ("url", "link_check"): "Your profile shows you often click links without checking. Pause and verify this one.",
    ("email", "link_check"): "Your profile shows you often click links without checking. Pause and verify this one.",
    ("email", "phishing_training"): "Tip: urgency, generic greetings and mismatched links are classic phishing signs.",
    ("password", "password_reuse"): "You told us you reuse passwords - if this one leaks, every account sharing it is exposed.",
    ("password", "password_manager"): "A password manager would let you use strong, unique passwords without memorising them.",
    ("password", "mfa"): "Enable MFA on this account so a stolen password alone isn't enough.",
    ("download", "antivirus"): "Your devices may lack active malware protection - extra caution is needed.",
    ("download", "updates"): "Outdated software makes malicious files more dangerous. Turn on automatic updates.",
    ("wifi", "public_wifi"): "You mentioned using public Wi-Fi for everything, including banking. This is one of your biggest risks.",
    ("url", "mfa"): "Without MFA, a single phished password gives attackers full access to your account.",
}


def maybe_intervene(db: Session, user: User, scan: ThreatScan, result: dict, context: dict | None = None) -> Intervention | None:
    profile = adaptive_profile(db, user)
    if scan.risk_score < profile["threshold"]:
        return None
    tpl = TEMPLATES[scan.scan_type]
    findings = result.get("findings") or [{"title": i} for i in result.get("issues", [])]
    top = ", ".join(f["title"] for f in findings[:2]).lower() or "multiple risk indicators"
    message = tpl["message"].format(top=top, **{k: result.get(k, "") for k in ("label", "crack_time", "filename", "ssid")})

    weak = weak_areas(profile["answers"])
    personal = [msg for (stype, qid), msg in PERSONALISED.items() if stype == scan.scan_type and qid in weak]
    if profile["tone"] == "firm":
        message = "You've proceeded past several recent warnings. " + message + " Please take this one seriously."
    if personal:
        message += " " + " ".join(dict.fromkeys(personal))

    actions = tpl["actions"][:1] if profile["tone"] == "brief" else tpl["actions"]
    severity = severity_for(max(scan.risk_score, 60 if profile["tone"] == "firm" and scan.risk_score >= 45 else 0))
    intervention = Intervention(
        user_id=user.id, scan_id=scan.id, kind=tpl["kind"], severity=severity, title=tpl["title"], message=message,
        actions=actions, context={**(context or {}), "threshold": profile["threshold"], "tone": profile["tone"],
                                  "risk_score": scan.risk_score, "target": scan.target[:200]},
    )
    db.add(intervention)
    return intervention
