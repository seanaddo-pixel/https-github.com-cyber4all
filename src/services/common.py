def clamp(value: float, lo: int = 0, hi: int = 100) -> int:
    return int(max(lo, min(hi, round(value))))


def verdict_for(score: int) -> str:
    if score >= 60:
        return "dangerous"
    if score >= 30:
        return "suspicious"
    return "safe"


def severity_for(score: int) -> str:
    if score >= 75:
        return "critical"
    if score >= 60:
        return "high"
    if score >= 30:
        return "medium"
    return "low"
