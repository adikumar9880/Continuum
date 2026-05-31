# Continuum

**Temporal Defect Change Detection** — Upload before/after images of defects (cracks, corrosion, rot, skin lesions, or custom categories), get an AI analysis of whether the defect has improved, deteriorated, or remained stable, then chat with Claude for detailed recommendations.

## Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion
- **Backend**: FastAPI + Python 3.13
- **Model**: scikit-learn (placeholder joblib) — replace with your trained model
- **AI**: Anthropic Claude (`claude-sonnet-4-6`)

## Prerequisites

- Node.js 18+
- Python 3.10+
- An Anthropic API key → [console.anthropic.com/settings/api-keys](https://console.anthropic.com/settings/api-keys)

## Quick Start

### 1. Clone and enter the repo

```bash
git clone <repo-url>
cd continuum
```

### 2. Set up the backend

```bash
cd backend

# Create virtual environment
py -m venv pyenv               # Windows (py launcher)
# python3 -m venv pyenv        # macOS/Linux

# Activate it
pyenv\Scripts\activate         # Windows
# source pyenv/bin/activate    # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Open .env and set your ANTHROPIC_API_KEY

# Generate the placeholder model (run once)
python model/create_placeholder_model.py

# Start the API server
uvicorn main:app --reload --port 8000
```

The backend will be available at `http://localhost:8000`.
Interactive API docs: `http://localhost:8000/docs`

### 3. Set up the frontend

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

The app will be available at `http://localhost:5173`.

## Getting an Anthropic API Key

1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Sign up or log in
3. Navigate to **Settings → API Keys**
4. Click **Create Key**, copy it
5. Paste it into `backend/.env` as `ANTHROPIC_API_KEY=sk-ant-...`

## Replacing the Placeholder Model

The placeholder model (`backend/model/placeholder_model.joblib`) uses simple image intensity statistics. To use your trained model:

1. Ensure your model exposes `.predict()` and `.predict_proba()` methods
2. Your model should accept a `(1, 512)` numpy array (256 grayscale features per image from a 16×16 resize)
3. Output classes must be: `'improved'`, `'deteriorated'`, or `'stable'`
4. Place your `.joblib` file at `backend/model/placeholder_model.joblib`
5. If your feature extraction differs, update `backend/model/predictor.py`

## Project Structure

```
continuum/
├── frontend/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/        # UI components
│   │   ├── pages/Home.tsx     # Main page & state machine
│   │   ├── api/client.ts      # API calls
│   │   └── types/index.ts     # TypeScript types
│   └── vite.config.ts         # Vite config (includes /api proxy)
│
└── backend/                   # FastAPI backend
    ├── main.py                # Entry point
    ├── model/
    │   ├── predictor.py       # Model inference
    │   └── placeholder_model.joblib
    ├── routes/
    │   ├── analyze.py         # POST /api/analyze
    │   └── chat.py            # POST /api/chat
    └── services/
        └── claude_service.py  # Claude API integration
```

## API Reference

### `POST /api/analyze`
Analyze before/after images for defect changes.

**Request**: `multipart/form-data`
- `before_image`: Image file
- `after_image`: Image file
- `category`: string (e.g., `"crack"`)

**Response**:
```json
{
  "result": "improved | deteriorated | stable",
  "confidence": 0.87,
  "details": {
    "before_mean_intensity": 0.423,
    "after_mean_intensity": 0.512,
    "intensity_delta": 0.089
  }
}
```

### `POST /api/chat`
Chat with Continuum AI using the analysis context.

**Request**:
```json
{
  "messages": [{"role": "user", "content": "..."}],
  "context": {
    "category": "crack",
    "analysis_result": "deteriorated",
    "confidence": 0.87,
    "details": {...},
    "session_id": "uuid"
  }
}
```

**Response**:
```json
{
  "message": "AI response text...",
  "role": "assistant"
}
```
