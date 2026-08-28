from __future__ import annotations
import itertools
import uuid
from datetime import datetime, timezone
from typing import Dict, List, Optional

from app.models.schemas import (
    Application,
    AppNotification,
    SOPDraft,
    ShortlistEntry,
    StudentDocument,
    StudentProfile,
    University,
    User,
)

_id_counter = itertools.count(1)


def new_id(prefix: str) -> str:
    return f"{prefix}_{next(_id_counter)}_{uuid.uuid4().hex[:6]}"


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class InMemoryStore:
    """
    A single-process, in-memory stand-in for the PostgreSQL + pgvector
    backend described in docs/Technical_Documentation_v2.md. Every method
    here maps 1:1 to a future real repository/service call — replace the
    body, keep the signature, and the routers above don't need to change.
    """

    def __init__(self) -> None:
        self.users: Dict[str, User] = {}
        self.passwords: Dict[str, str] = {}  # userId -> hashed password
        self.email_index: Dict[str, str] = {}  # email -> userId
        self.phone_index: Dict[str, str] = {}  # phone -> userId
        self.otps: Dict[str, dict] = {}  # phone -> {code, attempts, expires}
        self.oauth_index: Dict[str, str] = {}  # "provider:providerUserId" -> userId
        self.profiles: Dict[str, StudentProfile] = {}
        self.documents: Dict[str, List[StudentDocument]] = {}
        self.shortlists: Dict[str, List[ShortlistEntry]] = {}
        self.applications: Dict[str, List[Application]] = {}
        self.sops: Dict[str, List[SOPDraft]] = {}
        self.notifications: Dict[str, List[AppNotification]] = {}
        self.universities: List[University] = _seed_universities()

    # ── Users / profile ──

    def get_user_by_email(self, email: str) -> Optional[User]:
        user_id = self.email_index.get(email.lower())
        return self.users.get(user_id) if user_id else None

    def create_user(self, name: str, email: str, hashed_password: str) -> User:
        user_id = new_id("user")
        user = User(id=user_id, name=name, email=email, role="candidate", createdAt=now_iso())
        self.users[user_id] = user
        self.passwords[user_id] = hashed_password
        self.email_index[email.lower()] = user_id
        self.profiles[user_id] = StudentProfile(userId=user_id, fullName=name)
        self.documents[user_id] = []
        self.shortlists[user_id] = []
        self.applications[user_id] = []
        self.sops[user_id] = []
        self.notifications[user_id] = [
            AppNotification(
                id=new_id("notif"),
                userId=user_id,
                type="system",
                title="Welcome to EduTrust",
                body="Chat with Edu, your AI counselor, to build your study-abroad profile.",
                read=False,
                createdAt=now_iso(),
            )
        ]
        return user

    
    def get_user_by_phone(self, phone: str) -> Optional[User]:
        user_id = self.phone_index.get(phone)
        return self.users.get(user_id) if user_id else None

    def create_user_phone(self, name: str, phone: str, email: str | None = None) -> User:
        user_id = new_id("user")
        email = email or f"{phone.replace('+', '')}@phone.edutrust.local"
        user = User(id=user_id, name=name, email=email, role="candidate", createdAt=now_iso())
        self.users[user_id] = user
        self.phone_index[phone] = user_id
        self.email_index[email.lower()] = user_id
        self.passwords[user_id] = ""  # OTP users have no password
        self.profiles[user_id] = StudentProfile(userId=user_id, fullName=name)
        self.documents[user_id] = []
        self.shortlists[user_id] = []
        self.applications[user_id] = []
        self.sops[user_id] = []
        self.notifications[user_id] = [
            AppNotification(
                id=new_id("notif"),
                userId=user_id,
                type="system",
                title="Welcome to EduTrust",
                body="Chat with Edu, your AI counselor, to build your study-abroad profile.",
                read=False,
                createdAt=now_iso(),
            )
        ]
        return user

    def set_otp(self, phone: str, code: str, attempts: int = 0) -> None:
        from datetime import datetime, timedelta, timezone
        self.otps[phone] = {
            "code": code,
            "attempts": attempts,
            "expires": (datetime.now(timezone.utc) + timedelta(seconds=60)).isoformat(),
        }

    def get_otp(self, phone: str):
        return self.otps.get(phone)

    def clear_otp(self, phone: str) -> None:
        self.otps.pop(phone, None)

    
    def get_user_by_oauth(self, provider: str, provider_user_id: str) -> Optional[User]:
        key = f"{provider}:{provider_user_id}"
        user_id = self.oauth_index.get(key)
        return self.users.get(user_id) if user_id else None

    def link_oauth(self, user_id: str, provider: str, provider_user_id: str) -> None:
        self.oauth_index[f"{provider}:{provider_user_id}"] = user_id

    def get_or_create_oauth_user(
        self,
        provider: str,
        provider_user_id: str,
        email: Optional[str],
        name: Optional[str],
    ) -> tuple[User, bool]:
        """Returns (user, is_new)."""
        existing = self.get_user_by_oauth(provider, provider_user_id)
        if existing:
            return existing, False
        if email:
            by_email = self.get_user_by_email(email)
            if by_email:
                self.link_oauth(by_email.id, provider, provider_user_id)
                return by_email, False
        display = (name or "").strip() or (email.split("@")[0] if email else "Student")
        safe_email = email or f"{provider}_{provider_user_id}@oauth.edutrust.local"
        # Avoid collision
        if self.get_user_by_email(safe_email):
            safe_email = f"{provider}_{provider_user_id}_{uuid.uuid4().hex[:6]}@oauth.edutrust.local"
        user = self.create_user(display, safe_email, "")
        self.link_oauth(user.id, provider, provider_user_id)
        return user, True

    def get_profile(self, user_id: str) -> StudentProfile:
        return self.profiles.setdefault(user_id, StudentProfile(userId=user_id))

    def update_profile(self, user_id: str, patch: dict) -> StudentProfile:
        current = self.get_profile(user_id)
        data = current.model_dump()
        for key, value in patch.items():
            if value is not None:
                data[key] = value
        data["updatedAt"] = now_iso()
        updated = StudentProfile(**data)
        self.profiles[user_id] = updated
        return updated

    # ── Documents ──

    def add_document(self, user_id: str, doc: StudentDocument) -> StudentDocument:
        self.documents.setdefault(user_id, []).append(doc)
        return doc

    def list_documents(self, user_id: str) -> List[StudentDocument]:
        return self.documents.get(user_id, [])

    # ── Universities / shortlist ──

    def list_universities(self) -> List[University]:
        return self.universities

    def get_shortlist(self, user_id: str) -> List[ShortlistEntry]:
        return self.shortlists.get(user_id, [])

    def add_to_shortlist(self, user_id: str, entry: ShortlistEntry) -> ShortlistEntry:
        existing = self.shortlists.setdefault(user_id, [])
        if not any(e.universityId == entry.universityId for e in existing):
            existing.append(entry)
        return entry

    def remove_from_shortlist(self, user_id: str, university_id: str) -> None:
        self.shortlists[user_id] = [
            e for e in self.shortlists.get(user_id, []) if e.universityId != university_id
        ]

    # ── SOP ──

    def add_sop(self, user_id: str, sop: SOPDraft) -> SOPDraft:
        self.sops.setdefault(user_id, []).append(sop)
        return sop

    def list_sops(self, user_id: str) -> List[SOPDraft]:
        return self.sops.get(user_id, [])

    def update_sop(self, user_id: str, sop_id: str, content: str) -> Optional[SOPDraft]:
        for i, sop in enumerate(self.sops.get(user_id, [])):
            if sop.id == sop_id:
                updated = sop.model_copy(update={"content": content, "status": "Draft"})
                self.sops[user_id][i] = updated
                return updated
        return None

    # ── Applications ──

    def add_application(self, user_id: str, app: Application) -> Application:
        self.applications.setdefault(user_id, []).append(app)
        return app

    def list_applications(self, user_id: str) -> List[Application]:
        return self.applications.get(user_id, [])

    # ── Notifications ──

    def add_notification(self, user_id: str, notif: AppNotification) -> AppNotification:
        self.notifications.setdefault(user_id, []).insert(0, notif)
        return notif

    def list_notifications(self, user_id: str) -> List[AppNotification]:
        return self.notifications.get(user_id, [])

    def mark_notification_read(self, user_id: str, notif_id: str) -> Optional[AppNotification]:
        for i, n in enumerate(self.notifications.get(user_id, [])):
            if n.id == notif_id:
                updated = n.model_copy(update={"read": True})
                self.notifications[user_id][i] = updated
                return updated
        return None


def _seed_universities() -> List[University]:
    raw = [
        dict(name="University of Toronto", country="Canada", city="Toronto",
             courses=["MS Computer Science", "MBA", "Data Science"], ranking=21,
             tuitionPerYear=42000, currency="CAD", minCgpa=7.5, minEnglishScore=6.5,
             intakeMonths=["Fall", "Winter"]),
        dict(name="University of Melbourne", country="Australia", city="Melbourne",
             courses=["MS Computer Science", "MBA", "Civil Engineering"], ranking=33,
             tuitionPerYear=45000, currency="AUD", minCgpa=7.0, minEnglishScore=6.5,
             intakeMonths=["Fall", "Spring"]),
        dict(name="Technical University of Munich", country="Germany", city="Munich",
             courses=["MS Computer Science", "MS Mechanical Engineering", "Data Science"],
             ranking=28, tuitionPerYear=3000, currency="EUR", minCgpa=7.0, minEnglishScore=6.0,
             intakeMonths=["Fall", "Spring"]),
        dict(name="Arizona State University", country="United States", city="Tempe",
             courses=["MS Computer Science", "MBA", "Data Science"], ranking=115,
             tuitionPerYear=32000, currency="USD", minCgpa=6.5, minEnglishScore=6.0,
             intakeMonths=["Fall", "Spring", "Summer"]),
        dict(name="University of Manchester", country="United Kingdom", city="Manchester",
             courses=["MS Computer Science", "MBA", "Data Science"], ranking=32,
             tuitionPerYear=29000, currency="GBP", minCgpa=7.0, minEnglishScore=6.5,
             intakeMonths=["Fall"]),
        dict(name="National University of Singapore", country="Singapore", city="Singapore",
             courses=["MS Computer Science", "MBA", "Data Science"], ranking=8,
             tuitionPerYear=38000, currency="SGD", minCgpa=8.0, minEnglishScore=6.5,
             intakeMonths=["Fall"]),
        dict(name="Trinity College Dublin", country="Ireland", city="Dublin",
             courses=["MS Computer Science", "MBA", "Data Science"], ranking=98,
             tuitionPerYear=25000, currency="EUR", minCgpa=6.5, minEnglishScore=6.0,
             intakeMonths=["Fall"]),
        dict(name="University of Auckland", country="New Zealand", city="Auckland",
             courses=["MS Computer Science", "Civil Engineering", "Data Science"], ranking=68,
             tuitionPerYear=34000, currency="NZD", minCgpa=6.5, minEnglishScore=6.0,
             intakeMonths=["Fall", "Spring"]),
    ]
    return [University(id=new_id("uni"), **item) for item in raw]


store = InMemoryStore()
