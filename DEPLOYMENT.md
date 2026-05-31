# Continuum — Railway Deployment Guide

## Overview

This app is fully configured for one-click deployment on **Railway.app**:
- **Backend**: FastAPI + Python 3.13
- **Frontend**: React 19 + TypeScript (built and served from backend)
- **Model**: Random Forest (joblib)
- **AI**: Anthropic Claude

Everything runs as a **single Railway service** serving both the production frontend and the API.

---

## Prerequisites

1. **GitHub account** — Continuum must be pushed to a GitHub repo (private or public)
2. **Railway account** — [railway.app](https://railway.app) (free tier available)
3. **Anthropic API key** — [console.anthropic.com](https://console.anthropic.com/settings/api-keys)

---

## Deployment Steps

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: Continuum app ready for Railway"
git remote add origin https://github.com/YOUR_USERNAME/continuum.git
git branch -M main
git push -u origin main
```

### 2. Create Railway Project

1. Go to [railway.app](https://railway.app)
2. Click **"New Project"**
3. Select **"Deploy from GitHub"**
4. Authorize GitHub and select the `continuum` repo
5. Railway auto-detects the `railway.toml` and deploys

### 3. Set Environment Variables

Once the project is created:

1. Go to the **Variables** tab in Railway
2. Add the following variables:

   ```
   ANTHROPIC_API_KEY=sk-ant-v...  (your actual API key)
   ```

   (Other env vars have sensible defaults in `.env`)

3. Click **"Save"** and Railway will redeploy

### 4. Monitor Deployment

- Check the **"Logs"** tab to see the build and startup progress
- Once the service shows **"Running"**, your app is live
- The public URL appears in the **"Deployments"** section

### 5. Access Your App

Your app is available at the **Railway-assigned URL** (e.g., `continuum-prod-xyz.up.railway.app`).

- **Frontend**: `https://your-railway-url/`
- **API docs**: `https://your-railway-url/docs`
- **Health check**: `https://your-railway-url/health`

---

## What Railway Deploys

The `railway.toml` tells Railway to:

```toml
[deploy]
startCommand = "cd backend && uvicorn main:app --host 0.0.0.0 --port $PORT"
```

This command:
1. Builds the backend (`requirements.txt`)
2. Starts the API server
3. Serves the pre-built frontend (from `frontend/dist/`)

---

## Local Testing Before Deployment

To test that the production build works locally:

```bash
# 1. Build the frontend
cd frontend
npm run build

# 2. Start the backend (serves both API and built frontend)
cd ../backend
python -m uvicorn main:app --host 0.0.0.0 --port 8000

# 3. Open http://localhost:8000
```

---

## Troubleshooting

### "Module not found" errors on Railway

- Ensure `backend/requirements.txt` lists all dependencies
- Python 3.10+ is supported (Railway uses NIXPACKS auto-detect)

### API requests return 404

- Check that `/frontend/dist/` was built and committed (run `npm run build` before git push)
- Or verify the build log shows "frontend build successful"

### IMAGE_PATH or MODEL_PATH errors

- Ensure `backend/model/rf_model.joblib` exists
- Check `MODEL_PATH` in `.env` (default: `model/rf_model.joblib`)

### ANTHROPIC_API_KEY not recognized

- Verify the key is set in **Railway → Variables** (not in `.env` on Railway; `.env` is for local dev)
- Check there are no extra spaces or quotes in the key value

### CORS errors on mobile

- If accessing from a different domain, add it to `ALLOWED_ORIGINS` in `.env` **and** re-deploy
- In production (same domain), CORS should not be an issue

---

## CI/CD Flow

Every push to `main` triggers an auto-rebuild on Railway:

1. Railway checks out the latest code
2. Builds `npm run build` in `frontend/` → outputs `dist/`
3. Installs Python dependencies from `requirements.txt`
4. Starts the backend with the `startCommand` in `railway.toml`
5. App is live within 2–5 minutes

---

## Next Steps

- **Monitor logs** in Railway for errors
- **Test the full flow**: upload images → analyze → chat with Claude
- **Share the public URL** with users for mobile testing
- **Add custom domain** (Railway → Settings → Custom Domain)

---

## Support

- Railway docs: https://docs.railway.app
- Vite build: https://vitejs.dev/guide/build.html
- FastAPI static files: https://fastapi.tiangolo.com/tutorial/static-files/
