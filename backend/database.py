"""
TaskFlow Database Module
========================
SQLAlchemy ORM setup with SQLite.
Defines User and Item models with multi-user support.
"""

from sqlalchemy import create_engine, Column, Integer, String, ForeignKey
from sqlalchemy.orm import declarative_base, sessionmaker, relationship

# SQLite database file — auto-created in the backend/ folder
SQLALCHEMY_DATABASE_URL = "sqlite:///./app.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False}  # Needed for SQLite
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


# ── Models ──────────────────────────────────────────────────

class User(Base):
    """User account — stores hashed password (never plain text)."""
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)

    # Relationship: one user has many items
    items = relationship("Item", back_populates="owner")


class Item(Base):
    """Task/Item — belongs to a specific user via owner_id."""
    __tablename__ = "items"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    description = Column(String, default="")
    status = Column(String, default="Active")
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Relationship: each item belongs to one user
    owner = relationship("User", back_populates="items")


# Create all tables on import (safe to run multiple times)
Base.metadata.create_all(bind=engine)
