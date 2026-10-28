import re

from .common import clamp, verdict_for
from .url_analyzer import analyze_url

URGENCY = [
    "urgent", "immediately", "within 24 hours", "act now", "final notice", "suspended", "expire", "limited time",
    "last warning", "account will be closed", "unusual activity", "action required", "asap",
]
CREDENTIAL = [
    "verify your account", "confirm your password", "update your payment", "login to", "log in to",
    "enter your password", "social security", "ssn", "bank details", "credit card", "one-time code", "otp",
    "pin number", "confirm your identity",
]
FINANCIAL = ["wire transfer", "gift card", "bitcoin", "crypto", "invoice attached", "refund", "lottery", "prize",
             "inheritance", "you have won", "payment failed"]
GENERIC_GREETING = re.compile(r"\b(dear (customer|user|client|member|sir|madam|account holder)|hello user)\b", re.I)
URL_RE = re.compile(r"https?://[^\s<>\"')\]]+|www\.[^\s<>\"')\]]+", re.I)
ATTACH_RE = re.compile(r"\b[\w-]+\.(exe|scr|zip|rar|iso|js|vbs|html?|docm|xlsm|bat|apk)\b", re.I)
FREE_MAIL = {"gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "aol.com", "proton.me", "icloud.com", "mail.ru"}


def analyze_email(sender: str, subject: str, body: str) -> dict:
    text = f"{subject}\n{body}".lower()
    findings: list[dict] = []

    def flag(weight: int, title: str, detail: str):
        findings.append({"weight": weight, "title": title, "detail": detail})

    def hits(words):
        return [w for w in words if w in text]

    if u := hits(URGENCY):
        flag(min(25, 8 * len(u)), "Urgency / pressure language", "Contains: " + ", ".join(u[:4]))
    if c := hits(CREDENTIAL):
        flag(min(30, 12 * len(c)), "Requests sensitive information", "Contains: " + ", ".join(c[:4]))
    if f := hits(FINANCIAL):
        flag(min(20, 8 * len(f)), "Financial lure", "Contains: " + ", ".join(f[:4]))
    if GENERIC_GREETING.search(text):
        flag(8, "Generic greeting", "Legitimate organisations usually address you by name.")

    sender = sender.strip().lower()
    sender_domain = sender.rsplit("@", 1)[-1].strip(">") if "@" in sender else ""
    sender_base = sender_domain.split(".")[-2] if sender_domain.count(".") else sender_domain
    if sender_domain:
        if any(b in sender_domain for b in ("paypal", "apple", "microsoft", "amazon", "bank", "netflix")) and \
                sender_base not in ("paypal", "apple", "microsoft", "amazon", "netflix"):
            flag(25, "Spoofed-looking sender domain", f"'{sender_domain}' imitates a known brand.")
        if sender_domain in FREE_MAIL and any(w in text for w in ("bank", "paypal", "invoice", "account", "support team")):
            flag(15, "Free email provider for official business", f"Organisations don't send account notices from {sender_domain}.")
        if re.search(r"\d{4,}", sender_domain):
            flag(8, "Numeric sender domain", "Auto-generated domains are common in phishing.")

    urls = list(dict.fromkeys(URL_RE.findall(body)))[:10]
    url_results = [analyze_url(u) for u in urls]
    risky_urls = [r for r in url_results if r["verdict"] != "safe"]
    if risky_urls:
        flag(min(35, max(r["risk_score"] for r in risky_urls) // 2 + 10), "Suspicious links",
             f"{len(risky_urls)} of {len(urls)} link(s) look risky: " + ", ".join(r["host"] for r in risky_urls[:3]))
    if sender_domain and urls:
        foreign = [r["host"] for r in url_results if r["host"] and sender_base not in r["host"]]
        if foreign and len(foreign) == len(url_results):
            flag(10, "Links don't match sender", "Every link points somewhere other than the sender's domain.")

    if a := list(dict.fromkeys(m.group(0) for m in ATTACH_RE.finditer(body))):
        flag(25, "Dangerous attachment reference", "Mentions: " + ", ".join(a[:3]))

    score = clamp(sum(f["weight"] for f in findings))
    return {
        "risk_score": score, "verdict": verdict_for(score),
        "findings": sorted(findings, key=lambda f: -f["weight"]),
        "links": [{"url": r["url"], "risk_score": r["risk_score"], "verdict": r["verdict"]} for r in url_results],
    }
