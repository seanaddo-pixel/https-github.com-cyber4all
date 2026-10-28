"""AI layer: OpenAI (preferred) or Ollama, with a rule-based fallback coach when neither is configured."""
import json
import logging

import httpx

from ..config import OLLAMA_MODEL, OLLAMA_URL, OPENAI_API_KEY, OPENAI_MODEL

log = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are the Cyber4All Security Coach, a friendly, practical cybersecurity assistant for everyday \
(often non-technical) users. Give concise, actionable, accurate guidance. Prefer short paragraphs and bullet points. \
Explain the 'why' in plain language. Never help with attacking systems, malware creation or credential theft. \
If a user describes an active incident (hacked account, ransomware, scam payment), give immediate containment steps first."""


def provider() -> str:
    return "openai" if OPENAI_API_KEY else "ollama" if OLLAMA_URL else "built-in"


def _complete(messages: list[dict], max_tokens: int = 600) -> str | None:
    try:
        if OPENAI_API_KEY:
            resp = httpx.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {OPENAI_API_KEY}"},
                json={"model": OPENAI_MODEL, "messages": messages, "max_tokens": max_tokens, "temperature": 0.4},
                timeout=45,
            )
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"].strip()
        if OLLAMA_URL:
            resp = httpx.post(f"{OLLAMA_URL.rstrip('/')}/api/chat",
                              json={"model": OLLAMA_MODEL, "messages": messages, "stream": False}, timeout=120)
            resp.raise_for_status()
            return resp.json()["message"]["content"].strip()
    except (httpx.HTTPError, KeyError, ValueError) as exc:
        log.warning("AI provider call failed: %s", exc)
    return None


def profile_context(profile: dict) -> str:
    if profile.get("posture_score") is None:
        return "The user has not completed a security posture assessment yet."
    return (f"User security posture score: {profile['posture_score']}/100 ({profile['risk_level']} risk). "
            f"Assessment answers: {json.dumps(profile.get('answers'))}. "
            f"Intervention compliance rate: {profile['response_stats'].get('compliance_rate')}%. "
            "Tailor advice to their weak areas.")


def chat(history: list[dict], profile: dict) -> str:
    messages = [{"role": "system", "content": SYSTEM_PROMPT + "\n\n" + profile_context(profile)}, *history[-12:]]
    return _complete(messages) or fallback_reply(history[-1]["content"], profile)


def explain_scan(scan_type: str, target: str, result: dict) -> str | None:
    if provider() == "built-in":
        return None
    slim = {k: v for k, v in result.items() if k in ("risk_score", "verdict", "findings", "issues", "label", "virustotal")}
    prompt = (f"Analyse this {scan_type} security check for an everyday user. Target: {target[:500]}\n"
              f"Heuristic results: {json.dumps(slim, default=str)[:3000]}\n"
              "In 3-4 sentences, explain the overall risk in plain language and the single most important thing to do. "
              "If the heuristics look like false positives, say so.")
    return _complete([{"role": "system", "content": SYSTEM_PROMPT}, {"role": "user", "content": prompt}], max_tokens=250)


TOPICS = [
    (("phish", "scam", "suspicious email", "fake email"),
     "**Spotting phishing**\n- Check the sender's actual address, not just the display name.\n- Be wary of urgency (\"act within 24 hours\"), threats, or prizes.\n- Hover over links to see the real destination before clicking.\n- Never enter passwords from a link in an email - go to the site directly.\n- Paste suspicious messages into the **Phishing Detector** for an instant analysis."),
    (("password", "passphrase", "credential"),
     "**Strong passwords**\n- Use a unique password for every account.\n- Prefer passphrases: 4+ random words (e.g. `copper-tulip-orbit-raven`).\n- Use a password manager (Bitwarden, 1Password, or your OS keychain).\n- Turn on multi-factor authentication.\n- Test a password in the **Password Analyzer** - it also checks known breaches privately."),
    (("mfa", "2fa", "two-factor", "two factor", "authenticator", "passkey"),
     "**Multi-factor authentication**\n- MFA blocks the vast majority of automated account takeovers.\n- Best: passkeys or hardware keys. Good: authenticator apps. Okay: SMS.\n- Start with email, banking, and social media - your email resets everything else.\n- Save your backup codes somewhere safe."),
    (("wifi", "wi-fi", "hotspot", "vpn", "public network"),
     "**Public Wi-Fi safety**\n- Confirm the exact network name with staff - attackers create look-alike hotspots.\n- Avoid banking and shopping on public Wi-Fi, or use a trusted VPN / mobile data.\n- Turn off auto-join and file sharing.\n- Use the **Wi-Fi check** in Interventions before connecting."),
    (("hacked", "compromised", "breach", "stolen", "leaked"),
     "**If you think an account is compromised**\n1. Change the password immediately from a clean device.\n2. Sign out of all sessions and enable MFA.\n3. Check recovery email/phone and forwarding rules haven't been changed.\n4. Change the password anywhere else you reused it.\n5. Warn your contacts and monitor bank statements.\n6. Run a malware scan on your devices."),
    (("ransomware", "malware", "virus", "trojan", "download", "attachment"),
     "**Avoiding malware**\n- Only install software from official stores or vendor websites.\n- Never open unexpected attachments, especially `.exe`, `.zip`, `.iso`, or macro documents.\n- Keep your OS and apps on automatic updates.\n- Keep backups offline/cloud so ransomware can't hold your files hostage.\n- Use the **Download check** before opening files."),
    (("link", "url", "website", "site safe"),
     "**Checking links**\n- Look at the real domain: `paypal.com.secure-login.xyz` is *not* PayPal.\n- Watch for misspellings, extra hyphens, and unusual endings like `.zip` or `.top`.\n- Be cautious with shortened links.\n- Paste any link into the **URL Analyzer** for a risk score."),
    (("backup", "back up"),
     "**Backups (3-2-1 rule)**\n- 3 copies of important data, on 2 different media, with 1 offsite (e.g. cloud).\n- Automate it so you don't forget.\n- Test restoring a file occasionally."),
    (("update", "patch"),
     "**Updates**\n- Most attacks exploit vulnerabilities that already have fixes.\n- Turn on automatic updates for your OS, browser, and apps.\n- Replace devices that no longer receive security updates."),
]


def fallback_reply(question: str, profile: dict) -> str:
    q = question.lower()
    replies = [text for keys, text in TOPICS if any(k in q for k in keys)]
    if not replies:
        replies = ["I can help with phishing, passwords, MFA, public Wi-Fi, malware, backups, updates, and what to do if you've been hacked. "
                   "Try asking something like *\"How do I know if an email is phishing?\"*"]
    note = ""
    if profile.get("risk_level") in ("high", "critical"):
        note = f"\n\n_Your posture assessment shows **{profile['risk_level']}** risk ({profile['posture_score']}/100) - check the recommendations on your Posture page._"
    return "\n\n".join(replies[:2]) + note + "\n\n_(Built-in coach mode - add an OpenAI key or Ollama URL for full AI answers.)_"
