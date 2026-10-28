"""Context checks for everyday situations: downloading a file or joining a Wi-Fi network."""
import re

from .common import clamp, verdict_for
from .url_analyzer import analyze_url

EXECUTABLE = {"exe", "scr", "bat", "cmd", "msi", "com", "pif", "vbs", "vbe", "js", "jse", "wsf", "ps1", "hta",
              "jar", "apk", "dmg", "pkg", "app", "deb", "rpm", "sh", "lnk", "reg", "cpl"}
MACRO = {"docm", "xlsm", "pptm", "dotm", "xlam"}
ARCHIVE = {"zip", "rar", "7z", "iso", "img", "tar", "gz", "cab"}
DOCUMENT = {"pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "rtf", "html", "htm", "svg"}
TRUSTED_SOURCES = {"official vendor site", "app store", "company portal"}


def analyze_download(filename: str, source_url: str = "", source_type: str = "") -> dict:
    findings = []

    def flag(weight, title, detail):
        findings.append({"weight": weight, "title": title, "detail": detail})

    name = filename.strip()
    parts = name.lower().split(".")
    ext = parts[-1] if len(parts) > 1 else ""

    if len(parts) > 2 and parts[-2] in DOCUMENT | {"jpg", "png", "mp4", "mp3", "txt"} and ext in EXECUTABLE:
        flag(45, "Double file extension", f"'{name}' pretends to be a .{parts[-2]} but is actually a .{ext} program.")
    if ext in EXECUTABLE:
        flag(35, f"Executable file (.{ext})", "This file can run code and make changes to your device.")
    elif ext in MACRO:
        flag(30, f"Macro-enabled document (.{ext})", "Macros are a top malware delivery method. Never 'Enable Content' for unexpected files.")
    elif ext in ARCHIVE:
        flag(15, f"Compressed archive (.{ext})", "Archives can hide malicious files from scanners. Scan contents before opening.")
    elif ext in {"html", "htm", "svg"}:
        flag(20, f"Web file attachment (.{ext})", "HTML/SVG attachments are frequently used for credential phishing pages.")
    if re.search(r"(crack|keygen|patch|activator|free[-_ ]?download|torrent|nulled)", name, re.I):
        flag(35, "Pirated/cracked software indicators", "Cracked software is a major source of malware and info-stealers.")
    if re.search(r"\s{3,}", name) or "\u202e" in name:
        flag(30, "Obfuscated filename", "Hidden spaces or right-to-left characters disguise the real extension.")

    source = None
    if source_url:
        source = analyze_url(source_url)
        if source["verdict"] != "safe":
            flag(source["risk_score"] // 2, "Untrusted download source", f"The source {source['host']} looks {source['verdict']}.")
    if source_type == "email attachment" and ext in EXECUTABLE | MACRO | ARCHIVE:
        flag(20, "Risky file from email", "Unexpected attachments are the #1 malware vector. Verify with the sender by another channel.")
    if source_type in TRUSTED_SOURCES:
        flag(-15, "Trusted source", "Downloaded from an official/trusted source.")

    score = clamp(sum(f["weight"] for f in findings))
    return {"filename": name, "extension": ext, "risk_score": score, "verdict": verdict_for(score),
            "findings": sorted([f for f in findings if f["weight"] > 0], key=lambda f: -f["weight"]),
            "source": source}


def analyze_wifi(ssid: str, security: str, network_type: str, activity: str, vpn: bool) -> dict:
    findings = []

    def flag(weight, title, detail):
        findings.append({"weight": weight, "title": title, "detail": detail})

    security = security.lower()
    if security in ("open", "none"):
        flag(35, "Open (unencrypted) network", "Anyone nearby can see unencrypted traffic on this network.")
    elif security == "wep":
        flag(30, "Obsolete WEP encryption", "WEP can be cracked in minutes and offers almost no protection.")
    elif security == "wpa":
        flag(12, "Older WPA encryption", "WPA (v1) has known weaknesses; WPA2/WPA3 is preferred.")
    elif security == "unknown":
        flag(15, "Unknown security", "Check the network's security type in your device settings.")

    if network_type == "public":
        flag(20, "Public network", "Public hotspots can be monitored or impersonated by attackers ('evil twin').")
    if re.search(r"free|guest|public|wifi|hotspot|airport|hotel|cafe|starbucks", ssid, re.I) and network_type != "home":
        flag(10, "Generic hotspot name", "Attackers commonly create fake hotspots with names like this.")

    sensitive = {"banking": 25, "shopping": 20, "work": 15, "email": 10, "social": 5, "browsing": 0, "streaming": 0}
    if (w := sensitive.get(activity, 0)) and network_type != "home":
        flag(w, f"Sensitive activity: {activity}", "Avoid logging in to sensitive accounts on untrusted networks.")

    score = sum(f["weight"] for f in findings)
    if vpn:
        score *= 0.45
        findings.append({"weight": 0, "title": "VPN enabled", "detail": "A trusted VPN encrypts your traffic, greatly reducing risk."})
    score = clamp(score)
    return {"ssid": ssid, "risk_score": score, "verdict": verdict_for(score),
            "findings": sorted(findings, key=lambda f: -f["weight"])}
