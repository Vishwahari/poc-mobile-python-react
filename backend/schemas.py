"""
TaskFlow Pydantic Schemas
=========================
Request and response models for API validation.
"""

from pydantic import BaseModel


# ── Authentication ──────────────────────────────────────────

class LoginRequest(BaseModel):
    """Login request body."""
    username: str
    password: str


class LoginResponse(BaseModel):
    """Login response with JWT token."""
    token: str
    username: str
    role: str


# ── Items ───────────────────────────────────────────────────

class ItemCreate(BaseModel):
    """Request body for creating/updating an item."""
    name: str
    description: str
    status: str
    assignee_id: int | None = None
    comments: str | None = None


class ItemResponse(BaseModel):
    """Response body for an item (includes id)."""
    id: int
    name: str
    description: str
    status: str
    owner_id: int
    assignee_id: int | None = None
    comments: str | None = None

    class Config:
        from_attributes = True  # Allows creating from SQLAlchemy model


# ── User ────────────────────────────────────────────────────

class UserResponse(BaseModel):
    """Public user info (never includes password)."""
    id: int
    username: str

    class Config:
        from_attributes = True
