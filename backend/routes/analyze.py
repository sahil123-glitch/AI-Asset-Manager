"""
API routes for video analysis.
Handles the main /analyze-video endpoint with defensive error handling.
"""
from fastapi import APIRouter
from fastapi.responses import JSONResponse
from backend.models.schemas import (
    VideoRequest,
    AnalysisResponse,
    NoteSection,
    AgenticStep
)
from backend.services.transcript_service import TranscriptService
from backend.services.ai_service import AIService
import traceback

router = APIRouter()


@router.post("/analyze-video")
async def analyze_video(request: VideoRequest):
    """
    Analyze a YouTube video and generate study materials.
    Wrapped in full try/catch - never returns 502.
    """
    try:
        print(f"[analyze] Request received for video_id: {request.video_id}")

        if not AIService.check_api_key():
            print("[analyze] ERROR: API key not configured")
            return JSONResponse(
                status_code=200,
                content={
                    "success": False,
                    "error": "API key not configured. Please add GOOGLE_API_KEY to your Replit Secrets."
                }
            )

        video_id = request.video_id.strip()
        if not video_id:
            return JSONResponse(
                status_code=200,
                content={
                    "success": False,
                    "error": "Missing video ID. Please provide a valid YouTube video ID."
                }
            )

        print(f"[analyze] Fetching transcript for: {video_id}")
        transcript_service = TranscriptService()
        transcript, error = transcript_service.get_transcript(video_id)

        transcript_entries = []
        if error:
            print(f"[analyze] Transcript error: {error}")
            transcript = "Transcript is not available for this video."
        elif not transcript or len(transcript) < 50:
            print(f"[analyze] Transcript too short: {len(transcript) if transcript else 0} chars")
            transcript = "Transcript is not available for this video."
        else:
            print(f"[analyze] Transcript fetched: {len(transcript)} chars")
            transcript_entries = transcript_service.get_transcript_entries(video_id)

        truncated_transcript = transcript_service.truncate_transcript(transcript)

        print(f"[analyze] Calling Gemini AI (prompt length: {len(truncated_transcript)} chars)")
        try:
            ai_service = AIService()
            result = ai_service.analyze_transcript(truncated_transcript)
            print("[analyze] Gemini AI call successful")
        except Exception as ai_error:
            print(f"[analyze] Gemini AI error: {ai_error}")
            result = {
                "summary": "AI analysis could not be completed for this video. Please try again.",
                "notes": [],
                "agentic_plan": [],
                "key_insights": []
            }

        notes = []
        for n in result.get("notes", []):
            try:
                notes.append(
                    NoteSection(
                        heading=n.get("heading", ""),
                        points=n.get("points", [])
                    )
                )
            except Exception:
                pass

        agentic_plan = []
        for i, s in enumerate(result.get("agentic_plan", [])):
            try:
                agentic_plan.append(
                    AgenticStep(
                        step=s.get("step", i + 1),
                        concept=s.get("concept", ""),
                        explanation=s.get("explanation", ""),
                        diagram=s.get("diagram", ""),
                        animation=s.get("animation")
                    )
                )
            except Exception:
                pass

        response_data = AnalysisResponse(
            summary=result.get("summary", ""),
            notes=notes,
            agentic_plan=agentic_plan,
            video_title=None,
            transcript=transcript_entries if transcript_entries else None
        )

        print(f"[analyze] Sending response (summary length: {len(response_data.summary)}, notes: {len(notes)})")
        return response_data

    except Exception as e:
        print(f"[analyze] UNHANDLED ERROR: {e}")
        traceback.print_exc()
        return JSONResponse(
            status_code=200,
            content={
                "success": False,
                "error": f"An unexpected error occurred: {str(e)}"
            }
        )


@router.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "api_key_configured": AIService.check_api_key()
    }
