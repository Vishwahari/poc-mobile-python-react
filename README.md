# TaskFlow — Full-Stack Mobile App

A task management app built with **Python FastAPI** (backend + frontend), using **SQLite** database and **JWT authentication**.

## Folder Structure

```
poc-mobile-python-react/
├── backend/
│   ├── main.py             # FastAPI server (API + serves frontend)
│   ├── database.py         # SQLAlchemy models (User, Item)
│   ├── auth.py             # JWT tokens + bcrypt password hashing
│   ├── schemas.py          # Pydantic request/response schemas
│   ├── requirements.txt    # Python dependencies
│   └── static/
│       ├── index.html      # Frontend HTML
│       ├── styles.css      # Dark mode CSS
│       └── app.js          # Frontend JavaScript (login + CRUD)
├── .gitignore
└── README.md
```

---

## Quick Start

### 1. Install dependencies (one time)
```bash
cd backend
pip install -r requirements.txt
```

### 2. Run the app
```bash
python main.py
```

### 3. Open in browser
```
http://localhost:8000
```

**Login:** `admin` / `password123`

---

## Features

- Login with JWT authentication
- Create, Read, Update, Delete tasks
- Per-user data isolation (each user sees only their items)
- Premium dark mode UI
- SQLite database (auto-created on first run)
- Single command to run everything

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | No | Serves the web app |
| POST | `/api/login` | No | Login, returns JWT token |
| GET | `/api/items` | Yes | Get user's items |
| POST | `/api/items` | Yes | Create new item |
| PUT | `/api/items/{id}` | Yes | Update an item |
| DELETE | `/api/items/{id}` | Yes | Delete an item |
| GET | `/docs` | No | Swagger API docs |

## Tech Stack

| Component | Technology |
|-----------|------------|
| Backend | Python 3 + FastAPI |
| Database | SQLite + SQLAlchemy |
| Auth | JWT (python-jose) + bcrypt |
| Frontend | Plain HTML/CSS/JavaScript |

## Deploy Online (Free)

### Render.com
1. Push this repo to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Connect this repo, set **Root Directory** to `backend`
4. Build: `pip install -r requirements.txt`
5. Start: `uvicorn main:app --host 0.0.0.0 --port $PORT`

### Use on Phone
- Open the deployed URL in phone browser
- Tap menu → "Add to Home Screen"
- Or use [WebIntoApp.com](https://www.webintoapp.com/) to generate an APK
