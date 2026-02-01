"""
API routes for video analysis.
Handles the main /analyze-video endpoint.
"""
from fastapi import APIRouter, HTTPException
from backend.models.schemas import (
    VideoRequest,
    AnalysisResponse,
    ErrorResponse,
    NoteSection,
    AgenticStep
)
from backend.services.transcript_service import TranscriptService
from backend.services.ai_service import AIService

router = APIRouter()


@router.post(
    "/analyze-video",
    response_model=AnalysisResponse,
    responses={
        400: {"model": ErrorResponse, "description": "Bad request"},
        500: {"model": ErrorResponse, "description": "Server error"},
        503: {"model": ErrorResponse, "description": "API key not configured"}
    }
)
async def analyze_video(request: VideoRequest):
    """
    Analyze a YouTube video and generate study materials.
    
    This endpoint:
    1. Fetches the video transcript
    2. Processes it with Gemini AI
    3. Returns structured summary, notes, and learning plan
    """
    if not AIService.check_api_key():
        raise HTTPException(
            status_code=503,
            detail={
                "error": "API key not configured",
                "details": "Please add GOOGLE_API_KEY to your Replit Secrets. "
                          "Get a key from https://makersuite.google.com/app/apikey"
            }
        )
    
    video_id = request.video_id.strip()
    if not video_id:
        raise HTTPException(
            status_code=400,
            detail={"error": "Missing video_id", "details": "Please provide a valid YouTube video ID."}
        )
    
    transcript_service = TranscriptService()
    transcript, error = transcript_service.get_transcript(video_id)
    
    if error:
        raise HTTPException(
            status_code=400,
            detail={"error": "Transcript unavailable", "details": error}
        )
    
    if not transcript or len(transcript) < 50:
        raise HTTPException(
            status_code=400,
            detail={
                "error": "Insufficient content",
                "details": "The video transcript is too short or empty."
            }
        )
    
    truncated_transcript = transcript_service.truncate_transcript(transcript)
    
    try:
        ai_service = AIService()
        result = ai_service.analyze_transcript(truncated_transcript)
        
        notes = [
            NoteSection(heading=n.get("heading", ""), points=n.get("points", []))
            for n in result.get("notes", [])
        ]
        
        agentic_plan = [
            AgenticStep(
                step=s.get("step", i + 1),
                concept=s.get("concept", ""),
                explanation=s.get("explanation", ""),
                diagram=s.get("diagram", ""),
                animation=s.get("animation")
            )
            for i, s in enumerate(result.get("agentic_plan", []))
        ]
        
        return AnalysisResponse(
            summary=result.get("summary", ""),
            notes=notes,
            agentic_plan=agentic_plan,
            video_title=None
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={
                "error": "Analysis failed",
                "details": str(e)
            }
        )


@router.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "api_key_configured": AIService.check_api_key()
    }
