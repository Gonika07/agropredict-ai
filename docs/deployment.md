# Deployment Guide — AgroPredict AI 2.0

## 1. Backend on Render
1. Push repository to GitHub.
2. Create a **PostgreSQL** database on Render and copy its Internal/External `DATABASE_URL`.
3. Create a **Web Service** on Render:
   - **Root Directory:** `backend`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}`
4. Set Environment Variables on Render:
   - `APP_ENV=production`
   - `DATABASE_URL=<your-render-postgres-url>`
   - `SECRET_KEY=<32+-char-random-secret>`
   - `FRONTEND_ORIGINS=https://your-app.vercel.app`
   - `LLM_API_KEY=<optional-gemini-key>`
   - `MARKET_API_KEY=<optional-data-gov-in-key>`

## 2. Frontend on Vercel
1. Import the GitHub repository in Vercel.
2. Set **Root Directory** to `frontend`.
3. **Build Command:** `npm run build`
4. **Output Directory:** `dist`
5. Set Environment Variable:
   - `VITE_API_BASE_URL=https://your-backend.onrender.com/api/v1`
6. Redeploy after setting `VITE_API_BASE_URL` (Vite embeds env vars at build time).

## 3. Deployment Checklist
- [ ] `SECRET_KEY` is a strong random string
- [ ] `FRONTEND_ORIGINS` matches exact Vercel URL (no trailing slash)
- [ ] `VITE_API_BASE_URL` ends with `/api/v1`
- [ ] `/api/v1/health/ready` returns `{"status": "ready", "database": "connected"}`
