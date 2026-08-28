"""
Hybrid store: uses Neon Postgres for users/OTP/OAuth/profiles when DATABASE_URL
is set; falls back to in-memory for everything else (and for all data if no DB).
"""
from __future__ import annotations

from typing import Optional, Tuple

from app.db.session import DATABASE_URL, get_engine, init_db
from app.models.schemas import StudentProfile, User
from app.store import store as memory_store


class HybridStore:
    """
    Drop-in facade used by routers.
    Auth-critical paths prefer Postgres when configured.
    """

    def __init__(self):
        self.memory = memory_store
        self._pg_ready = False
        if DATABASE_URL:
            try:
                self._pg_ready = init_db()
                print(f"[EduTrust] Neon Postgres connected. Tables ready.")
            except Exception as e:
                print(f"[EduTrust] DATABASE_URL set but connection failed: {e}")
                print("[EduTrust] Falling back to in-memory store.")
                self._pg_ready = False
        else:
            print("[EduTrust] No DATABASE_URL — using in-memory store.")

    @property
    def using_postgres(self) -> bool:
        return self._pg_ready

    def _repo(self):
        from app.db.session import get_engine
        from sqlalchemy.orm import sessionmaker
        from app.db.repository import PostgresUserRepository

        engine = get_engine()
        Session = sessionmaker(bind=engine)
        return PostgresUserRepository(Session())

    # ── Users ──

    def get_user_by_email(self, email: str) -> Optional[User]:
        if self._pg_ready:
            return self._repo().get_user_by_email(email)
        return self.memory.get_user_by_email(email)

    def get_user_by_phone(self, phone: str) -> Optional[User]:
        if self._pg_ready:
            return self._repo().get_user_by_phone(phone)
        return self.memory.get_user_by_phone(phone)

    def create_user(self, name: str, email: str, hashed_password: str) -> User:
        if self._pg_ready:
            return self._repo().create_user(name, email, hashed_password)
        return self.memory.create_user(name, email, hashed_password)

    def create_user_phone(self, name: str, phone: str, email: str | None = None) -> User:
        if self._pg_ready:
            return self._repo().create_user_phone(name, phone, email)
        return self.memory.create_user_phone(name, phone, email)

    @property
    def passwords(self):
        """Compatibility for auth login path when using memory."""
        return self.memory.passwords

    def get_password_hash(self, user_id: str) -> str:
        if self._pg_ready:
            return self._repo().get_password_hash(user_id)
        return self.memory.passwords.get(user_id, "")

    def get_user(self, user_id: str) -> Optional[User]:
        if self._pg_ready:
            return self._repo().get_user_by_id(user_id)
        return self.memory.users.get(user_id)

    # ── OTP ──

    def set_otp(self, phone: str, code: str, attempts: int = 0) -> None:
        if self._pg_ready:
            self._repo().set_otp(phone, code, attempts)
        else:
            self.memory.set_otp(phone, code, attempts)

    def get_otp(self, phone: str):
        if self._pg_ready:
            return self._repo().get_otp(phone)
        return self.memory.get_otp(phone)

    def clear_otp(self, phone: str) -> None:
        if self._pg_ready:
            self._repo().clear_otp(phone)
        else:
            self.memory.clear_otp(phone)

    # ── OAuth ──

    def get_or_create_oauth_user(
        self,
        provider: str,
        provider_user_id: str,
        email: Optional[str],
        name: Optional[str],
    ) -> Tuple[User, bool]:
        if self._pg_ready:
            return self._repo().get_or_create_oauth_user(provider, provider_user_id, email, name)
        return self.memory.get_or_create_oauth_user(provider, provider_user_id, email, name)

    # ── Profile ──

    def get_profile(self, user_id: str) -> StudentProfile:
        if self._pg_ready:
            return self._repo().get_profile(user_id)
        return self.memory.get_profile(user_id)

    def update_profile(self, user_id: str, patch: dict) -> StudentProfile:
        if self._pg_ready:
            return self._repo().update_profile(user_id, patch)
        return self.memory.update_profile(user_id, patch)

    # Delegate remaining domains to memory for now
    def __getattr__(self, name):
        return getattr(self.memory, name)


# Singleton used by the app
hybrid_store = HybridStore()
