"""
SQLAlchemy ORM models for Neon Postgres.
Maps closely to the in-memory store and Pydantic schemas.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    JSON,
)
from sqlalchemy.orm import DeclarativeBase, relationship


def utcnow():
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    metadata = __import__('sqlalchemy').MetaData(schema='edutrust_app')



class UserRow(Base):
    __tablename__ = "users"

    id = Column(String(64), primary_key=True)
    name = Column(String(255), nullable=False, default="Student")
    email = Column(String(320), nullable=False, unique=True, index=True)
    phone = Column(String(32), nullable=True, unique=True, index=True)
    role = Column(String(32), nullable=False, default="candidate")
    password_hash = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    oauth_accounts = relationship("OAuthAccountRow", back_populates="user", cascade="all, delete-orphan")
    profile = relationship("ProfileRow", back_populates="user", uselist=False, cascade="all, delete-orphan")


class OAuthAccountRow(Base):
    __tablename__ = "oauth_accounts"
    __table_args__ = (UniqueConstraint("provider", "provider_user_id", name="uq_oauth_provider_user"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(64), ForeignKey("edutrust_app.users.id", ondelete="CASCADE"), nullable=False, index=True)
    provider = Column(String(32), nullable=False)  # google | apple | linkedin | meta
    provider_user_id = Column(String(255), nullable=False)
    email = Column(String(320), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("UserRow", back_populates="oauth_accounts")


class ProfileRow(Base):
    __tablename__ = "profiles"

    user_id = Column(String(64), ForeignKey("edutrust_app.users.id", ondelete="CASCADE"), primary_key=True)
    full_name = Column(String(255), nullable=True)
    date_of_birth = Column(String(32), nullable=True)
    highest_qualification = Column(String(128), nullable=True)
    cgpa = Column(Float, nullable=True)
    cgpa_scale = Column(Float, nullable=True)
    graduation_year = Column(Integer, nullable=True)
    active_backlogs = Column(Integer, nullable=True)
    english_test = Column(String(32), nullable=True)
    english_score = Column(Float, nullable=True)
    work_experience_years = Column(Float, nullable=True)
    preferred_countries = Column(JSON, nullable=True)
    preferred_courses = Column(JSON, nullable=True)
    preferred_intake = Column(String(64), nullable=True)
    budget_min = Column(Float, nullable=True)
    budget_max = Column(Float, nullable=True)
    budget_currency = Column(String(8), nullable=True)
    notes = Column(Text, nullable=True)
    updated_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("UserRow", back_populates="profile")


class OtpRow(Base):
    __tablename__ = "otps"

    phone = Column(String(32), primary_key=True)
    code = Column(String(12), nullable=False)
    attempts = Column(Integer, nullable=False, default=0)
    expires_at = Column(DateTime(timezone=True), nullable=False)


class DocumentRow(Base):
    __tablename__ = "documents"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("edutrust_app.users.id", ondelete="CASCADE"), nullable=False, index=True)
    type = Column(String(64), nullable=False)
    file_name = Column(String(512), nullable=False)
    uri = Column(Text, nullable=True)
    size_bytes = Column(Integer, nullable=True)
    status = Column(String(64), nullable=False, default="Pending Verification")
    ocr_extracted_text = Column(Text, nullable=True)
    ocr_confidence = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class NotificationRow(Base):
    __tablename__ = "notifications"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("edutrust_app.users.id", ondelete="CASCADE"), nullable=False, index=True)
    type = Column(String(64), nullable=False, default="system")
    title = Column(String(255), nullable=False)
    body = Column(Text, nullable=False)
    read = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
