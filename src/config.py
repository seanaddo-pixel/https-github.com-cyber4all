import os
import secrets
from pathlib import Path

from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")


def _env(name: str, default: str = "") -> str:
    return (os.getenv(name) or default).strip()


DB_URL = _env("DB_URL", f"sqlite:///{ROOT_DIR / 'cyber4all.db'}")
OPENAI_API_KEY = _env("OPENAI_API") or _env("OPENAI_API_KEY")
OPENAI_MODEL = _env("OPENAI_MODEL", "gpt-4o-mini")
OLLAMA_URL = _env("OLLAMA_URL")
OLLAMA_MODEL = _env("OLLAMA_MODEL", "llama3.1")
VIRUSTOTAL_API_KEY = _env("VIRUSTOTAL_API_KEY")
JWT_SECRET = _env("JWT_SECRET") or secrets.token_urlsafe(48)
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_MINUTES = int(_env("JWT_EXPIRE_MINUTES", "1440"))
CORS_ORIGINS = [o.strip() for o in _env("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
FRONTEND_DIST = ROOT_DIR / "frontend" / "dist"
