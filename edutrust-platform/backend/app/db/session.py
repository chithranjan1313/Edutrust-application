"""
Neon Postgres connection for EduTrust.

Set DATABASE_URL in .env (Neon dashboard → Connection string):

  postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require

Example Neon host looks like:
  ep-xxxx.ap-southeast-1.aws.neon.tech
"""
from __future__ import annotations

import os
from typing import Generator, Optional

from dotenv import load_dotenv

load_dotenv()

DATABASE_URL: Optional[str] = (os.getenv("DATABASE_URL") or "").strip() or None

_engine = None
_SessionLocal = None


def get_engine():
    global _engine, _SessionLocal
    if not DATABASE_URL:
        return None
    if _engine is None:
        from sqlalchemy import create_engine
        from sqlalchemy.orm import sessionmaker

        # Neon requires SSL; connection string should include sslmode=require
        from sqlalchemy import event, text as sa_text

        _engine = create_engine(
            DATABASE_URL,
            pool_pre_ping=True,
            pool_size=5,
            max_overflow=10,
            connect_args={"connect_timeout": 15},
        )

        @event.listens_for(_engine, "connect")
        def _set_search_path(dbapi_conn, connection_record):
            cursor = dbapi_conn.cursor()
            cursor.execute("SET search_path TO edutrust_app, public")
            cursor.close()

        _SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=_engine)
    return _engine


def get_session() -> Generator:
    """Yield a SQLAlchemy session. Raises if DATABASE_URL is not set."""
    get_engine()
    if _SessionLocal is None:
        raise RuntimeError(
            "DATABASE_URL is not set. Add your Neon connection string to backend/.env"
        )
    db = _SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> bool:
    """Create schema + tables if DATABASE_URL is configured. Returns True if Postgres is active."""
    engine = get_engine()
    if engine is None:
        return False
    from sqlalchemy import text
    from app.db.models import Base

    with engine.begin() as conn:
        conn.execute(text("CREATE SCHEMA IF NOT EXISTS edutrust_app"))
        # Ensure search_path includes our schema for this connection
        conn.execute(text("SET search_path TO edutrust_app, public"))
    Base.metadata.create_all(bind=engine)
    return True
