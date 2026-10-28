import base64

import httpx

from ..config import VIRUSTOTAL_API_KEY


def virustotal_url_report(url: str) -> dict | None:
    """Look up an existing VirusTotal report for a URL. Returns None when not configured or unreachable."""
    if not VIRUSTOTAL_API_KEY:
        return None
    url_id = base64.urlsafe_b64encode(url.encode()).decode().rstrip("=")
    headers = {"x-apikey": VIRUSTOTAL_API_KEY}
    try:
        resp = httpx.get(f"https://www.virustotal.com/api/v3/urls/{url_id}", headers=headers, timeout=8)
        if resp.status_code == 404:
            httpx.post("https://www.virustotal.com/api/v3/urls", headers=headers, data={"url": url}, timeout=8)
            return {"available": True, "found": False, "message": "No existing report; URL submitted for scanning."}
        resp.raise_for_status()
    except httpx.HTTPError:
        return {"available": False, "found": False, "message": "VirusTotal lookup failed."}
    attrs = resp.json()["data"]["attributes"]
    stats = attrs.get("last_analysis_stats", {})
    return {
        "available": True,
        "found": True,
        "malicious": stats.get("malicious", 0),
        "suspicious": stats.get("suspicious", 0),
        "harmless": stats.get("harmless", 0),
        "undetected": stats.get("undetected", 0),
        "categories": sorted(set((attrs.get("categories") or {}).values()))[:5],
        "reputation": attrs.get("reputation"),
    }
