"""
TaskFlow API — Main Application
================================
FastAPI server with JWT authentication and CRUD operations.

Run:   python main.py
Docs:  http://localhost:8000/docs (Swagger UI)

Endpoints:
  POST   /api/login          Login and get JWT token
  GET    /api/items           Get all items (for current user)
  POST   /api/items           Create a new item
  PUT    /api/items/{id}      Update an item
  DELETE /api/items/{id}      Delete an item
"""

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session
from contextlib import asynccontextmanager
import uvicorn
import os

from database import engine, SessionLocal, User, Item, Base
from auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
)
from schemas import LoginRequest, LoginResponse, ItemCreate, ItemResponse


# ── Database Dependency ─────────────────────────────────────

def get_db():
    """Yields a database session, auto-closes after request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ── Startup: Seed Admin User ────────────────────────────────

def initialize_database():
    """
    Called once on server startup.
    Creates the admin user and sample items if they don't exist.
    """
    db = SessionLocal()
    try:
        # Create admin user if not exists
        admin = db.query(User).filter(User.username == "admin").first()
        if not admin:
            admin = User(
                username="admin",
                hashed_password=hash_password("password123")
            )
            db.add(admin)
            db.commit()
            db.refresh(admin)
            print("[OK] Created admin user (admin / password123)")

            # Seed sample items for the admin user
            sample_items = [
                Item(
                    name="TaskFlow App",
                    description="Mobile app built with Python + React",
                    status="Active",
                    owner_id=admin.id
                ),
                Item(
                    name="Python Backend",
                    description="FastAPI server for data processing",
                    status="Active",
                    owner_id=admin.id
                ),
                Item(
                    name="Database Setup",
                    description="SQLite + SQLAlchemy integration",
                    status="Pending",
                    owner_id=admin.id
                ),
            ]
            db.add_all(sample_items)
            db.commit()
            print(f"[OK] Seeded {len(sample_items)} sample items")
        else:
            print("[OK] Admin user already exists")
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Runs on server startup and shutdown."""
    initialize_database()
    yield


# ── Create FastAPI App ──────────────────────────────────────

app = FastAPI(
    title="TaskFlow API",
    description="Backend API for the TaskFlow mobile app",
    version="1.0.0",
    lifespan=lifespan,
)

# ── CORS Middleware ─────────────────────────────────────────
# Allow all origins — required for Capacitor (Android/iOS) and web access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Serve Frontend (static HTML/CSS/JS) ─────────────────────

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")

# Mount static files (CSS, JS)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


# ── Auth Routes ─────────────────────────────────────────────

@app.post("/api/login", response_model=LoginResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    """
    Authenticate user and return a JWT token.
    
    - **username**: User's username (e.g., "admin")
    - **password**: User's password (e.g., "password123")
    """
    # Find user by username
    user = db.query(User).filter(User.username == data.username).first()

    # Verify user exists and password matches
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )

    # Create JWT token with user info
    token = create_access_token({
        "sub": user.username,
        "user_id": user.id
    })

    return LoginResponse(token=token, username=user.username)


# ── Item CRUD Routes (Protected) ───────────────────────────

@app.get("/api/items", response_model=list[ItemResponse])
def get_items(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all items belonging to the current user."""
    items = db.query(Item).filter(Item.owner_id == current_user["user_id"]).all()
    return items


@app.post("/api/items", response_model=ItemResponse, status_code=status.HTTP_201_CREATED)
def create_item(
    item: ItemCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new item for the current user."""
    new_item = Item(
        name=item.name,
        description=item.description,
        status=item.status,
        owner_id=current_user["user_id"]
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    return new_item


@app.put("/api/items/{item_id}", response_model=ItemResponse)
def update_item(
    item_id: int,
    item: ItemCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update an existing item (must belong to current user)."""
    db_item = db.query(Item).filter(
        Item.id == item_id,
        Item.owner_id == current_user["user_id"]
    ).first()

    if not db_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found"
        )

    db_item.name = item.name
    db_item.description = item.description
    db_item.status = item.status
    db.commit()
    db.refresh(db_item)
    return db_item


@app.delete("/api/items/{item_id}")
def delete_item(
    item_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete an item (must belong to current user)."""
    db_item = db.query(Item).filter(
        Item.id == item_id,
        Item.owner_id == current_user["user_id"]
    ).first()

    if not db_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found"
        )

    db.delete(db_item)
    db.commit()
    return {"status": "deleted", "id": item_id}


# ── Serve index.html at root ────────────────────────────────

@app.get("/", response_class=HTMLResponse)
def serve_frontend():
    """Serve the TaskFlow web app."""
    index_path = os.path.join(STATIC_DIR, "index.html")
    with open(index_path, "r", encoding="utf-8") as f:
        return f.read()


# ── Run Server ──────────────────────────────────────────────

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    print(f"\n{'='*50}")
    print(f"  TaskFlow running on http://localhost:{port}")
    print(f"  API docs: http://localhost:{port}/docs")
    print(f"{'='*50}\n")
    uvicorn.run(app, host="0.0.0.0", port=port, log_level="info")
