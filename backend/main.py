"""
FastAPI application entry point for YouTube Study Assistant.
This is the main server that handles video analysis requests.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routes.analyze import router as analyze_router
from backend.routes.pdf import router as pdf_router
from backend.routes.chat import router as chat_router
import os

app = FastAPI(
    title="YouTube Study Assistant API",
    description="AI-powered video transcript analysis for generating study materials",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze_router, prefix="/api", tags=["Analysis"])
app.include_router(pdf_router, prefix="/api", tags=["PDF"])
app.include_router(chat_router, prefix="/api", tags=["Chat"])


@app.get("/")
async def root():
    """Root endpoint with API information."""
    return {
        "name": "YouTube Study Assistant API",
        "version": "1.0.0",
        "endpoints": {
            "analyze": "POST /api/analyze-video",
            "health": "GET /api/health",
            "pdf": "POST /api/generate-pdf",
            "chat": "POST /api/chat"
        },
        "api_key_configured": bool(os.environ.get("GOOGLE_API_KEY"))
    }


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 5000))
    uvicorn.run(app, host="0.0.0.0", port=port)
