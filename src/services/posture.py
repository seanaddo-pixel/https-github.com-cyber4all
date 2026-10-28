"""Security Posture Profiler: questionnaire definition and scoring."""

QUESTIONS = [
    {"id": "password_reuse", "category": "Authentication", "question": "How often do you reuse the same password across accounts?",
     "options": [("never", "Never - every account is unique", 10), ("sometimes", "For some less important accounts", 5), ("often", "I use the same few passwords everywhere", 0)],
     "tip": "Use a unique password for every account so one breach can't unlock the others."},
    {"id": "password_manager", "category": "Authentication", "question": "Do you use a password manager?",
     "options": [("dedicated", "Yes, a dedicated manager (Bitwarden, 1Password...)", 10), ("browser", "My browser's built-in manager", 7), ("none", "No, I remember or write them down", 0)],
     "tip": "Adopt a password manager to generate and store strong, unique passwords."},
    {"id": "mfa", "category": "Authentication", "question": "Is multi-factor authentication (MFA) enabled on your important accounts?",
     "options": [("all", "Yes, on all important accounts", 10), ("some", "On some accounts", 5), ("none", "No / not sure", 0)],
     "tip": "Enable MFA (authenticator app or passkey) on email, banking and social accounts first."},
    {"id": "updates", "category": "Device Security", "question": "How do you handle software and OS updates?",
     "options": [("auto", "Automatic updates are on", 10), ("weekly", "I install them within a week", 6), ("rarely", "I postpone them / rarely update", 0)],
     "tip": "Turn on automatic updates; most attacks exploit already-patched vulnerabilities."},
    {"id": "screen_lock", "category": "Device Security", "question": "How are your phone and computer locked?",
     "options": [("strong", "Biometric or strong PIN/password", 10), ("weak", "Simple pattern or 4-digit PIN", 5), ("none", "No lock", 0)],
     "tip": "Use a strong screen lock with biometrics and auto-lock after a short timeout."},
    {"id": "antivirus", "category": "Device Security", "question": "Do your devices have active malware protection?",
     "options": [("yes", "Yes, and it's up to date", 10), ("unsure", "Not sure", 4), ("no", "No", 0)],
     "tip": "Keep built-in protection (e.g. Microsoft Defender, XProtect, Play Protect) enabled and updated."},
    {"id": "backups", "category": "Data Protection", "question": "How do you back up important files?",
     "options": [("auto", "Automatic, regular backups (cloud or external)", 10), ("occasional", "Occasionally, manually", 5), ("never", "I don't back up", 0)],
     "tip": "Follow the 3-2-1 rule: 3 copies, 2 media types, 1 offsite - it's your best defence against ransomware."},
    {"id": "app_permissions", "category": "Data Protection", "question": "Do you review app permissions (camera, location, contacts)?",
     "options": [("regularly", "Regularly", 10), ("occasionally", "Occasionally", 5), ("never", "Never", 0)],
     "tip": "Review app permissions every few months and remove access that isn't needed."},
    {"id": "social_sharing", "category": "Data Protection", "question": "How visible is your personal info on social media?",
     "options": [("private", "Private profiles, minimal personal info", 10), ("mixed", "Some public posts and details", 5), ("public", "Fully public, including birthday/location", 0)],
     "tip": "Limit public personal details; attackers use them for password guessing and social engineering."},
    {"id": "public_wifi", "category": "Network Security", "question": "How do you use public Wi-Fi?",
     "options": [("vpn", "Never, or only with a VPN", 10), ("browsing", "Only for casual browsing", 6), ("everything", "For everything, including banking", 0)],
     "tip": "Avoid sensitive activity on public Wi-Fi, or use a trusted VPN / mobile data."},
    {"id": "home_router", "category": "Network Security", "question": "Is your home router secured?",
     "options": [("secured", "Default password changed, WPA2/WPA3 on", 10), ("unsure", "Not sure", 4), ("default", "Still on default settings", 0)],
     "tip": "Change the router's admin password, enable WPA2/WPA3 and keep its firmware updated."},
    {"id": "link_check", "category": "Threat Awareness", "question": "What do you do with unexpected links in emails or messages?",
     "options": [("verify", "Verify the sender/URL before clicking", 10), ("sometimes", "Sometimes check", 5), ("click", "Usually just click", 0)],
     "tip": "Hover to preview links and verify unexpected requests through a separate, trusted channel."},
    {"id": "phishing_training", "category": "Threat Awareness", "question": "Have you learned to recognise phishing and scams?",
     "options": [("recent", "Yes, within the last year", 10), ("old", "A long time ago", 5), ("never", "Never", 0)],
     "tip": "Refresh your phishing awareness - try analysing suspicious emails in Cyber4All's Phishing Detector."},
]

_BY_ID = {q["id"]: q for q in QUESTIONS}


def public_questions() -> list[dict]:
    return [{"id": q["id"], "category": q["category"], "question": q["question"],
             "options": [{"value": v, "label": label} for v, label, _ in q["options"]]} for q in QUESTIONS]


def risk_level(score: int) -> str:
    return "low" if score >= 80 else "moderate" if score >= 60 else "high" if score >= 40 else "critical"


def score_assessment(answers: dict[str, str]) -> dict:
    cats: dict[str, list[int]] = {}
    recs = []
    for q in QUESTIONS:
        points = {v: p for v, _, p in q["options"]}
        got = points.get(answers.get(q["id"], ""), 0)
        best = max(points.values())
        c = cats.setdefault(q["category"], [0, 0])
        c[0] += got
        c[1] += best
        if got < best:
            recs.append({"question_id": q["id"], "category": q["category"], "priority": "high" if got == 0 else "medium", "text": q["tip"]})
    total = sum(c[0] for c in cats.values())
    possible = sum(c[1] for c in cats.values())
    score = round(total / possible * 100)
    recs.sort(key=lambda r: r["priority"] != "high")
    return {
        "score": score,
        "risk_level": risk_level(score),
        "category_scores": {k: round(v[0] / v[1] * 100) for k, v in cats.items()},
        "recommendations": recs,
    }


def weak_areas(answers: dict | None) -> set[str]:
    """Question ids answered with the worst option - used to personalise interventions."""
    if not answers:
        return set()
    out = set()
    for qid, val in answers.items():
        q = _BY_ID.get(qid)
        if q and {v: p for v, _, p in q["options"]}.get(val) == 0:
            out.add(qid)
    return out
