"""
Database engine, session factory, and FastAPI dependency.

Usage in routers / services::

    from app.database.db import get_db

    @router.get("/items")
    def list_items(db: Session = Depends(get_db)):
        ...
"""

import logging
from typing import Generator

from sqlalchemy import create_engine
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session, sessionmaker

from app.config.settings import settings

logger = logging.getLogger(__name__)

# ── Engine & session factory ──────────────────────────────────────────
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=1800,
    # Supabase session-mode poolers enforce a small per-session client limit.
    # Keep the application below that limit even with concurrent requests.
    pool_size=5,
    max_overflow=0,
    pool_timeout=30,
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


# ── FastAPI dependency ────────────────────────────────────────────────
def get_db() -> Generator[Session, None, None]:
    """Yield a database session and ensure it is closed after the request.

    Intended for use with ``Depends(get_db)`` in FastAPI path operations.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        try:
            db.close()
        except OperationalError:
            # The provider may close an idle connection while the request is
            # finishing. It is not reusable, and the next request will obtain
            # a fresh connection through pool_pre_ping.
            logger.warning("Discarding a database session whose connection closed during cleanup")
