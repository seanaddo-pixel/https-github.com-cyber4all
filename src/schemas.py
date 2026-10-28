from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class RegisterIn(BaseModel):
    full_name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(ORM):
    id: int
    email: str
    full_name: str
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class AssessmentIn(BaseModel):
    answers: dict[str, str]


class AssessmentOut(ORM):
    id: int
    score: int
    risk_level: str
    answers: dict
    category_scores: dict
    recommendations: list
    created_at: datetime


class UrlIn(BaseModel):
    url: str = Field(min_length=3, max_length=2048)


class EmailIn(BaseModel):
    sender: str = Field(default="", max_length=320)
    subject: str = Field(default="", max_length=500)
    body: str = Field(min_length=1, max_length=20000)


class PasswordIn(BaseModel):
    password: str = Field(min_length=1, max_length=256)
    check_breaches: bool = True


class DownloadIn(BaseModel):
    filename: str = Field(min_length=1, max_length=300)
    source_url: str = Field(default="", max_length=2048)
    source_type: Literal["", "website", "email attachment", "messaging app", "official vendor site", "app store", "company portal", "usb"] = ""


class WifiIn(BaseModel):
    ssid: str = Field(min_length=1, max_length=64)
    security: Literal["open", "wep", "wpa", "wpa2", "wpa3", "unknown"]
    network_type: Literal["home", "work", "public", "unknown"]
    activity: Literal["browsing", "streaming", "social", "email", "shopping", "banking", "work"]
    vpn: bool = False


class InterventionOut(ORM):
    id: int
    scan_id: int | None
    kind: str
    severity: str
    title: str
    message: str
    actions: list
    context: dict
    user_response: str | None
    acknowledged: bool
    created_at: datetime
    responded_at: datetime | None


class ScanOut(ORM):
    id: int
    scan_type: str
    target: str
    risk_score: int
    verdict: str
    details: dict
    created_at: datetime


class AnalysisOut(BaseModel):
    scan: ScanOut
    result: dict
    intervention: InterventionOut | None = None
    ai_summary: str | None = None


class RespondIn(BaseModel):
    response: Literal["followed", "proceeded", "dismissed"]


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=4000)


class ChatMessageOut(ORM):
    id: int
    role: str
    content: str
    created_at: datetime
