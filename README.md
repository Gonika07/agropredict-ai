# AgroPredict AI 2.0

**Smart Agriculture Through Machine Learning.**

> *Predict Smarter. Harvest Better.*

AgroPredict AI 2.0 is a full-stack agricultural intelligence platform combining real machine learning crop yield prediction, weather intelligence, market price tracking, AI agricultural assistance, and model explainability.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React, Axios, React Router
- **Backend:** Python 3.13, FastAPI, Uvicorn, SQLAlchemy, Pydantic v2, JWT + bcrypt
- **ML Engine:** Scikit-learn, Pandas, NumPy, Joblib, Matplotlib
- **Database:** SQLite (local dev) / PostgreSQL (production)

---

## Local Development Setup

### 1. Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt -r requirements-dev.txt
copy .env.example .env
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000
```
API docs: `http://localhost:8000/docs`

### 2. Frontend
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```
App URL: `http://localhost:5173`

### 3. Train ML Models
```powershell
cd backend
.\.venv\Scripts\python ..\ml\scripts\train_yield_models.py
```
