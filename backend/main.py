import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from routes.analyze import router as analyze_router
from routes.chat import router as chat_router

load_dotenv()

app = FastAPI(
    title='Continuum API',
    description='Temporal defect change detection and AI consultation API',
    version='1.0.0',
)

# CORS — allow the Vite dev server and any configured production origins
origins = [o.strip() for o in os.getenv('ALLOWED_ORIGINS', 'http://localhost:5173').split(',')]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

app.include_router(analyze_router, prefix='/api', tags=['analysis'])
app.include_router(chat_router, prefix='/api', tags=['chat'])


@app.get('/health', tags=['system'])
def health():
    return {'status': 'ok', 'service': 'continuum-api'}


# ─── Static file serving for production frontend ───
# Mount the dist folder at the root so asset URLs work correctly
_DIST_DIR = Path(__file__).parent.parent / 'frontend' / 'dist'
if _DIST_DIR.exists():
    # Serve all files (JS/CSS/assets) and fall back to index.html for SPA routes
    app.mount(
        '/',
        StaticFiles(directory=_DIST_DIR, html=True),
        name='spa',
    )

