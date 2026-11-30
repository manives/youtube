import os
import logging
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.templating import Jinja2Templates

from .api.routes_health import router as health_router
from .api.routes_analysis import router as analysis_router
from .api.routes_chord_sheet import router as chord_sheet_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("cifra_engine")

app = FastAPI(
    title="CifraEngine - Motor de Análise Harmônica e Cifras",
    description="Serviço local de processamento de áudio, detecção de acordes, tonalidade, BPM e geração de cifras sincronizadas.",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Rotas de API
app.include_router(health_router)
app.include_router(analysis_router)
app.include_router(chord_sheet_router)

# Template Web UI
template_dir = os.path.join(os.path.dirname(__file__), "templates")
templates = Jinja2Templates(directory=template_dir)


@app.get("/", response_class=HTMLResponse, tags=["Web UI"])
def serve_web_ui(request: Request):
    """
    Interface Web interativa para teste e visualização da análise musical e cifras.
    """
    return templates.TemplateResponse("index.html", {"request": request})


if __name__ == "__main__":
    import uvicorn
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("app.main:app", host=host, port=port, reload=True)
