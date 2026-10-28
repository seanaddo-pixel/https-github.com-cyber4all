import hashlib
import math
import re

import httpx

from .common import clamp

COMMON = {
    "123456", "password", "123456789", "12345678", "12345", "qwerty", "abc123", "football", "1234567", "monkey",
    "111111", "letmein", "1234", "1234567890", "dragon", "baseball", "sunshine", "iloveyou", "trustno1", "princess",
    "admin", "welcome", "666666", "password1", "qwerty123", "000000", "master", "login", "starwars", "passw0rd",
    "shadow", "superman", "michael", "hello", "freedom", "whatever", "qazwsx", "654321", "charlie", "donald",
    "p@ssw0rd", "p@ssword", "admin123", "root", "changeme", "secret", "zaq12wsx", "1q2w3e4r", "iloveu", "summer2024",
}
KEYBOARD_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890"]
LEET = str.maketrans({"0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i"})
GUESSES_PER_SECOND = 1e10  # offline attack on a fast hash with GPU rig


def _charset_size(pw: str) -> int:
    size = 0
    if re.search(r"[a-z]", pw):
        size += 26
    if re.search(r"[A-Z]", pw):
        size += 26
    if re.search(r"\d", pw):
        size += 10
    if re.search(r"[^a-zA-Z0-9]", pw):
        size += 33
    return size or 1


def _humanize(seconds: float) -> str:
    for unit, span in (("centuries", 3.15e9), ("years", 3.15e7), ("days", 86400), ("hours", 3600), ("minutes", 60)):
        if seconds >= span:
            value = seconds / span
            return "millions of years" if unit == "centuries" and value > 1e4 else f"{value:,.0f} {unit}"
    return "instantly" if seconds < 1 else f"{seconds:.0f} seconds"


def check_breach(password: str) -> int | None:
    """Have I Been Pwned k-anonymity lookup. Only the first 5 hash chars ever leave the server."""
    sha1 = hashlib.sha1(password.encode()).hexdigest().upper()
    prefix, suffix = sha1[:5], sha1[5:]
    try:
        resp = httpx.get(f"https://api.pwnedpasswords.com/range/{prefix}", timeout=5,
                         headers={"Add-Padding": "true", "User-Agent": "Cyber4All-Agent"})
        resp.raise_for_status()
    except httpx.HTTPError:
        return None
    for line in resp.text.splitlines():
        h, _, count = line.partition(":")
        if h == suffix:
            return int(count)
    return 0


def analyze_password(password: str, check_breaches: bool = True) -> dict:
    issues, tips = [], []
    lower = password.lower()
    entropy = len(password) * math.log2(_charset_size(password))

    if len(password) < 8:
        issues.append("Shorter than 8 characters")
    elif len(password) < 12:
        tips.append("Use at least 12-16 characters; length is the biggest factor in strength.")
    if not re.search(r"[A-Z]", password):
        tips.append("Add uppercase letters.")
    if not re.search(r"[a-z]", password):
        tips.append("Add lowercase letters.")
    if not re.search(r"\d", password):
        tips.append("Add numbers.")
    if not re.search(r"[^a-zA-Z0-9]", password):
        tips.append("Add symbols such as ! # % or spaces.")

    if lower in COMMON or lower.translate(LEET) in COMMON:
        issues.append("Appears in lists of the most common passwords")
        entropy = min(entropy, 10)
    if re.search(r"(.)\1{2,}", password):
        issues.append("Contains repeated characters (e.g. 'aaa')")
        entropy *= 0.8
    for row in KEYBOARD_ROWS:
        if any(row[i:i + 4] in lower for i in range(len(row) - 3)):
            issues.append("Contains keyboard or numeric sequences (e.g. 'qwer', '1234')")
            entropy *= 0.7
            break
    if re.search(r"(19|20)\d{2}", password):
        issues.append("Contains a year, which attackers guess early")
        entropy *= 0.9
    if re.fullmatch(r"[A-Za-z]+\d{1,4}[!@#$%]?", password):
        issues.append("Follows the predictable 'Word + numbers' pattern")
        entropy *= 0.75

    breach_count = check_breach(password) if check_breaches else None
    if breach_count:
        issues.insert(0, f"Found in {breach_count:,} known data breaches")
        entropy = min(entropy, 15)

    strength = clamp(entropy / 90 * 100)
    label = "very weak" if strength < 25 else "weak" if strength < 45 else "fair" if strength < 65 else "strong" if strength < 85 else "very strong"
    if issues or strength < 65:
        tips.append("Consider a passphrase of 4+ random words, and store it in a password manager.")
    tips.append("Enable multi-factor authentication wherever possible.")

    return {
        "strength_score": strength,
        "risk_score": 100 - strength,
        "label": label,
        "entropy_bits": round(entropy, 1),
        "length": len(password),
        "crack_time": _humanize(2 ** entropy / GUESSES_PER_SECOND),
        "breach_count": breach_count,
        "issues": issues,
        "suggestions": list(dict.fromkeys(tips)),
    }
