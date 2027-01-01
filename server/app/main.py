from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.core.config import get_settings
from app.core.logging import configure_logging
from app.services.audit import init_db


app = FastAPI(title="IT Support Agentic RAG Copilot", version="1.0.0")
configure_logging()
settings = get_settings()
init_db()

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://it-support-agentic-rag-copilot.vercel.app/",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



app.include_router(router)

@app.get("/")
def home():
    return {
        "status": "success",
        "message": "IT Support Agentic RAG Copilot API is running",
        "app_name": settings.app_name,
    }