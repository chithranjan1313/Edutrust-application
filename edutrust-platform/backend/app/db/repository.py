"""
Postgres-backed repository used when DATABASE_URL (Neon) is set.
Keeps the same method names as InMemoryStore for auth/profile/OTP/OAuth.
Other domains (universities, SOP, apps) still use in-memory until migrated.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple

from sqlalchemy.orm import Session

from app.db.models import OAuthAccountRow, OtpRow, ProfileRow, UserRow, NotificationRow
from app.models.schemas import StudentProfile, User, AppNotification
from app.store import new_id, now_iso


class PostgresUserRepository:
    def __init__(self, session: Session):
        self.s = session

    def get_user_by_email(self, email: str) -> Optional[User]:
        row = self.s.query(UserRow).filter(UserRow.email == email.lower()).first()
        return self._to_user(row) if row else None

    def get_user_by_phone(self, phone: str) -> Optional[User]:
        row = self.s.query(UserRow).filter(UserRow.phone == phone).first()
        return self._to_user(row) if row else None

    def get_user_by_id(self, user_id: str) -> Optional[User]:
        row = self.s.query(UserRow).filter(UserRow.id == user_id).first()
        return self._to_user(row) if row else None

    def create_user(self, name: str, email: str, hashed_password: str) -> User:
        user_id = new_id("user")
        row = UserRow(
            id=user_id,
            name=name,
            email=email.lower(),
            password_hash=hashed_password or None,
            role="candidate",
        )
        self.s.add(row)
        self.s.flush()  # ensure user exists before FKs
        self.s.add(ProfileRow(user_id=user_id, full_name=name))
        self.s.add(
            NotificationRow(
                id=new_id("notif"),
                user_id=user_id,
                type="system",
                title="Welcome to EduTrust",
                body="Chat with Edu, your AI counselor, to build your study-abroad profile.",
                read=False,
            )
        )
        self.s.commit()
        return self._to_user(row)

    def create_user_phone(self, name: str, phone: str, email: str | None = None) -> User:
        email = (email or f"{phone.replace('+', '')}@phone.edutrust.local").lower()
        user_id = new_id("user")
        row = UserRow(
            id=user_id,
            name=name,
            email=email,
            phone=phone,
            password_hash=None,
            role="candidate",
        )
        self.s.add(row)
        self.s.flush()  # ensure user row exists before FK inserts
        self.s.add(ProfileRow(user_id=user_id, full_name=name))
        self.s.add(
            NotificationRow(
                id=new_id("notif"),
                user_id=user_id,
                type="system",
                title="Welcome to EduTrust",
                body="Chat with Edu, your AI counselor, to build your study-abroad profile.",
                read=False,
            )
        )
        self.s.commit()
        return self._to_user(row)

    def get_password_hash(self, user_id: str) -> str:
        row = self.s.query(UserRow).filter(UserRow.id == user_id).first()
        return (row.password_hash if row and row.password_hash else "") or ""

    def update_user_name(self, user_id: str, name: str) -> User:
        row = self.s.query(UserRow).filter(UserRow.id == user_id).first()
        if not row:
            raise ValueError("user not found")
        row.name = name
        self.s.commit()
        return self._to_user(row)

    # ── OTP ──

    def set_otp(self, phone: str, code: str, attempts: int = 0) -> None:
        expires = datetime.now(timezone.utc) + timedelta(seconds=60)
        existing = self.s.query(OtpRow).filter(OtpRow.phone == phone).first()
        if existing:
            existing.code = code
            existing.attempts = attempts
            existing.expires_at = expires
        else:
            self.s.add(OtpRow(phone=phone, code=code, attempts=attempts, expires_at=expires))
        self.s.commit()

    def get_otp(self, phone: str) -> Optional[dict]:
        row = self.s.query(OtpRow).filter(OtpRow.phone == phone).first()
        if not row:
            return None
        return {
            "code": row.code,
            "attempts": row.attempts,
            "expires": row.expires_at.isoformat(),
        }

    def bump_otp_attempt(self, phone: str) -> int:
        row = self.s.query(OtpRow).filter(OtpRow.phone == phone).first()
        if not row:
            return 0
        row.attempts += 1
        self.s.commit()
        return row.attempts

    def clear_otp(self, phone: str) -> None:
        self.s.query(OtpRow).filter(OtpRow.phone == phone).delete()
        self.s.commit()

    # ── OAuth ──

    def get_user_by_oauth(self, provider: str, provider_user_id: str) -> Optional[User]:
        acc = (
            self.s.query(OAuthAccountRow)
            .filter(
                OAuthAccountRow.provider == provider,
                OAuthAccountRow.provider_user_id == provider_user_id,
            )
            .first()
        )
        if not acc:
            return None
        return self.get_user_by_id(acc.user_id)

    def link_oauth(self, user_id: str, provider: str, provider_user_id: str, email: Optional[str] = None) -> None:
        existing = (
            self.s.query(OAuthAccountRow)
            .filter(
                OAuthAccountRow.provider == provider,
                OAuthAccountRow.provider_user_id == provider_user_id,
            )
            .first()
        )
        if existing:
            return
        self.s.add(
            OAuthAccountRow(
                user_id=user_id,
                provider=provider,
                provider_user_id=provider_user_id,
                email=email,
            )
        )
        self.s.commit()

    def get_or_create_oauth_user(
        self,
        provider: str,
        provider_user_id: str,
        email: Optional[str],
        name: Optional[str],
    ) -> Tuple[User, bool]:
        existing = self.get_user_by_oauth(provider, provider_user_id)
        if existing:
            return existing, False
        if email:
            by_email = self.get_user_by_email(email)
            if by_email:
                self.link_oauth(by_email.id, provider, provider_user_id, email)
                return by_email, False
        display = (name or "").strip() or (email.split("@")[0] if email else "Student")
        safe_email = (email or f"{provider}_{provider_user_id}@oauth.edutrust.local").lower()
        if self.get_user_by_email(safe_email):
            safe_email = f"{provider}_{provider_user_id}_{uuid.uuid4().hex[:6]}@oauth.edutrust.local"
        user = self.create_user(display, safe_email, "")
        self.link_oauth(user.id, provider, provider_user_id, email)
        return user, True

    # ── Profile ──

    def get_profile(self, user_id: str) -> StudentProfile:
        row = self.s.query(ProfileRow).filter(ProfileRow.user_id == user_id).first()
        if not row:
            row = ProfileRow(user_id=user_id)
            self.s.add(row)
            self.s.commit()
        return StudentProfile(
            userId=user_id,
            fullName=row.full_name,
            dateOfBirth=row.date_of_birth,
            highestQualification=row.highest_qualification,
            cgpa=row.cgpa,
            cgpaScale=row.cgpa_scale,
            graduationYear=row.graduation_year,
            activeBacklogs=row.active_backlogs,
            englishTest=row.english_test,
            englishScore=row.english_score,
            workExperienceYears=row.work_experience_years,
            preferredCountries=row.preferred_countries,
            preferredCourses=row.preferred_courses,
            preferredIntake=row.preferred_intake,
            budgetMin=row.budget_min,
            budgetMax=row.budget_max,
            budgetCurrency=row.budget_currency,
            notes=row.notes,
            updatedAt=row.updated_at.isoformat() if row.updated_at else None,
        )

    def update_profile(self, user_id: str, patch: dict) -> StudentProfile:
        row = self.s.query(ProfileRow).filter(ProfileRow.user_id == user_id).first()
        if not row:
            row = ProfileRow(user_id=user_id)
            self.s.add(row)
        mapping = {
            "fullName": "full_name",
            "dateOfBirth": "date_of_birth",
            "highestQualification": "highest_qualification",
            "cgpa": "cgpa",
            "cgpaScale": "cgpa_scale",
            "graduationYear": "graduation_year",
            "activeBacklogs": "active_backlogs",
            "englishTest": "english_test",
            "englishScore": "english_score",
            "workExperienceYears": "work_experience_years",
            "preferredCountries": "preferred_countries",
            "preferredCourses": "preferred_courses",
            "preferredIntake": "preferred_intake",
            "budgetMin": "budget_min",
            "budgetMax": "budget_max",
            "budgetCurrency": "budget_currency",
            "notes": "notes",
        }
        for k, v in patch.items():
            if v is None:
                continue
            col = mapping.get(k)
            if col:
                setattr(row, col, v)
        row.updated_at = datetime.now(timezone.utc)
        self.s.commit()
        return self.get_profile(user_id)

    @staticmethod
    def _to_user(row: UserRow) -> User:
        return User(
            id=row.id,
            name=row.name,
            email=row.email,
            role=row.role or "candidate",
            createdAt=row.created_at.isoformat() if row.created_at else now_iso(),
        )
