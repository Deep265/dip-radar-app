# DipRadar Backend — UV Quickstart Guide

This Python backend is managed using **uv** (fast Python package manager).

## 🚀 Running with `uv`

### 1. Run the Backend Server
From the project root:
```bash
uv run --project backend python backend/server.py
```
Or from the `backend/` directory:
```bash
cd backend
uv run python server.py
```

### 2. Run with Auto-reload (Development Mode)
```bash
cd backend
uv run uvicorn server:app --reload --port 8000
```

### 3. Add or Install Dependencies
```bash
cd backend
uv pip install -r requirements.txt
```

---

## 🌐 Endpoints
- **Web Dashboard**: [http://localhost:8000](http://localhost:8000)
- **API Health**: [http://localhost:8000/api/health](http://localhost:8000/api/health)
- **Dips Feed**: [http://localhost:8000/api/dips?threshold=3.0](http://localhost:8000/api/dips?threshold=3.0)
- **OpenAPI Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
