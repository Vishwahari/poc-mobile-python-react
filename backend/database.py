"""
TaskFlow Database Module
========================
SQLAlchemy ORM setup with SQLite.
Defines User and Item models with multi-user support.
"""

from sqlalchemy import create_engine, Column, Integer, String, ForeignKey
from sqlalchemy.orm import declarative_base, sessionmaker, relationship
import os

# Check for DATABASE_URL environment variable (used by Koyeb/Neon)
DATABASE_URL = os.environ.get("DATABASE_URL")

if DATABASE_URL:
    # Fix postgres:// to postgresql:// if necessary (SQLAlchemy requires postgresql://)
    if DATABASE_URL.startswith("postgres://"):
        DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)
    
    # Connect to PostgreSQL
    engine = create_engine(DATABASE_URL)
else:
    # Fallback to local SQLite database
    DATABASE_URL = "sqlite:///./app.db"
    engine = create_engine(
        DATABASE_URL,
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
    role = Column(String, default="member")

    # Relationship: one user has many items
    items = relationship("Item", foreign_keys="[Item.owner_id]", back_populates="owner")
    assigned_items = relationship("Item", foreign_keys="[Item.assignee_id]", back_populates="assignee")


class Item(Base):
    """Task/Item — belongs to a specific user via owner_id."""
    __tablename__ = "items"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    description = Column(String, default="")
    status = Column(String, default="Active")
    comments = Column(String, default="")
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    assignee_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    # Relationship: each item belongs to one user
    owner = relationship("User", foreign_keys=[owner_id], back_populates="items")
    # Relationship: an item can be assigned to a user
    assignee = relationship("User", foreign_keys=[assignee_id], back_populates="assigned_items")


# Create all tables on import (safe to run multiple times)
Base.metadata.create_all(bind=engine)
