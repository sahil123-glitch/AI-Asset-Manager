"""
Pydantic schemas for request/response models.
These define the structure of data flowing through our API.
"""
from pydantic import BaseModel, Field
from typing import List, Optional


class VideoRequest(BaseModel):
    """Request model for video analysis."""
    video_id: str = Field(..., description="YouTube video ID to analyze")


class NoteSection(BaseModel):
    """A single section of study notes with a heading and bullet points."""
    heading: str = Field(..., description="Section heading")
    points: List[str] = Field(..., description="Bullet points for this section")


class AgenticStep(BaseModel):
    """A single step in the agentic learning plan."""
    step: int = Field(..., description="Step number in the learning sequence")
    concept: str = Field(..., description="Name of the concept being taught")
    explanation: str = Field(..., description="Detailed explanation of the concept")
    diagram: str = Field(..., description="Suggested diagram description (Mermaid.js)")
    animation: Optional[str] = Field(None, description="Optional animation suggestion")


class AnalysisResponse(BaseModel):
    """Complete response from video analysis."""
    summary: str = Field(..., description="5-8 line summary of the video content")
    notes: List[NoteSection] = Field(..., description="Structured study notes")
    agentic_plan: List[AgenticStep] = Field(..., description="Step-by-step learning plan")
    video_title: Optional[str] = Field(None, description="Title of the video if available")


class ErrorResponse(BaseModel):
    """Error response model."""
    error: str = Field(..., description="Error message")
    details: Optional[str] = Field(None, description="Additional error details")
