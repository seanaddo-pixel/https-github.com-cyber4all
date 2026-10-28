import ipaddress
import re
from urllib.parse import urlparse

from .common import clamp, verdict_for

SUSPICIOUS_TLDS = {
    "zip", "mov", "xyz", "top", "click", "country", "kim", "gq", "tk", "ml", "cf", "ga", "work",
    "loan", "racing", "review", "download", "stream", "rest", "fit", "cam", "icu", "buzz", "support",
}
SHORTENERS = {
    "bit.ly", "tinyurl.com", "goo.gl", "t.co", "ow.ly", "is.gd", "buff.ly", "rebrand.ly", "cutt.ly",
    "shorturl.at", "rb.gy", "tiny.cc", "s.id",
}
BRANDS = [
    "paypal", "apple", "microsoft", "office365", "outlook", "google", "amazon", "netflix", "facebook",
    "instagram", "whatsapp", "bankofamerica", "chase", "wellsfargo", "dhl", "fedex", "linkedin", "coinbase",
    "binance", "metamask",
]
PHISH_WORDS = [
    "login", "signin", "sign-in", "verify", "verification", "account", "update", "secure", "banking",
    "confirm", "password", "wallet", "suspend", "unlock", "billing", "invoice", "reset", "webscr",
]
RISKY_EXTENSIONS = (".exe", ".scr", ".bat", ".cmd", ".msi", ".apk", ".js", ".vbs", ".jar", ".ps1", ".iso", ".hta")
LEET = str.maketrans({"0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s"})


def _registered_domain(host: str) -> str:
    parts = host.split(".")
    if len(parts) >= 3 and len(parts[-1]) == 2 and parts[-2] in {"co", "com", "org", "net", "gov", "ac", "edu"}:
        return ".".join(parts[-3:])
    return ".".join(parts[-2:])


def _normalize(url: str) -> str:
    url = url.strip()
    if not re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", url):
        url = "http://" + url
    return url


def analyze_url(raw_url: str) -> dict:
    url = _normalize(raw_url)
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    path_q = (parsed.path + ("?" + parsed.query if parsed.query else "")).lower()
    findings: list[dict] = []

    def flag(weight: int, title: str, detail: str):
        findings.append({"weight": weight, "title": title, "detail": detail})

    if not host:
        return {
            "url": raw_url, "normalized_url": url, "host": "", "risk_score": 50, "verdict": "suspicious",
            "findings": [{"weight": 50, "title": "Unparseable URL", "detail": "The link could not be parsed into a valid host."}],
        }

    if parsed.scheme == "http":
        flag(10, "No HTTPS encryption", "Traffic to this site is not encrypted; data you submit can be intercepted.")
    elif parsed.scheme not in ("https", "http"):
        flag(25, f"Unusual scheme '{parsed.scheme}'", "Non-web schemes can trigger downloads or run scripts.")

    try:
        ipaddress.ip_address(host)
        flag(30, "Raw IP address instead of domain", "Legitimate services rarely ask you to visit a bare IP address.")
    except ValueError:
        pass

    if "@" in parsed.netloc:
        flag(30, "'@' symbol in address", "Everything before '@' is ignored by the browser; this is a classic disguise trick.")
    if host.startswith("xn--") or ".xn--" in host:
        flag(30, "Punycode / look-alike characters", "The domain uses encoded international characters that can mimic real brands.")

    tld = host.rsplit(".", 1)[-1]
    if tld in SUSPICIOUS_TLDS:
        flag(15, f"High-abuse top-level domain (.{tld})", "This TLD is disproportionately used in phishing and malware campaigns.")

    registered = _registered_domain(host)
    if registered in SHORTENERS:
        flag(20, "URL shortener", "Shortened links hide the real destination. Expand it before trusting it.")

    subdomain_count = max(0, host.count(".") - registered.count("."))
    if subdomain_count >= 3:
        flag(15, "Excessive subdomains", f"{subdomain_count} subdomain levels can be used to bury a fake brand name.")
    if host.count("-") >= 3:
        flag(10, "Many hyphens in domain", "Hyphen-heavy domains are commonly generated for phishing.")
    if len(url) > 100:
        flag(10, "Very long URL", f"{len(url)} characters; long URLs are often used to hide the real destination.")
    if parsed.port and parsed.port not in (80, 443):
        flag(10, f"Non-standard port {parsed.port}", "Legitimate sites normally use standard web ports.")

    reg_label = registered.split(".")[0]
    normalized_label = host.translate(LEET)
    for brand in BRANDS:
        if brand in normalized_label and reg_label != brand:
            flag(35, f"Brand impersonation: '{brand}'",
                 f"The address references {brand} but the real domain is {registered}.")
            break

    hits = [w for w in PHISH_WORDS if w in path_q or w in host]
    if hits:
        flag(min(20, 7 * len(hits)), "Credential-harvesting keywords", "Contains: " + ", ".join(hits[:5]))

    if parsed.path.lower().endswith(RISKY_EXTENSIONS):
        flag(30, "Direct link to executable file", "This link downloads a file that can run code on your device.")
    if re.search(r"(redirect|url|next|goto|dest)=https?", parsed.query, re.I):
        flag(10, "Embedded redirect", "The link forwards you to another site, a common evasion technique.")

    score = clamp(sum(f["weight"] for f in findings))
    return {
        "url": raw_url, "normalized_url": url, "host": host, "registered_domain": registered,
        "risk_score": score, "verdict": verdict_for(score),
        "findings": sorted(findings, key=lambda f: -f["weight"]),
    }
