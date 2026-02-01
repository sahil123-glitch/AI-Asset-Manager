"""
PDF generation route for exporting study materials.
"""
from fastapi import APIRouter, Response
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Optional
from io import BytesIO
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, ListFlowable, ListItem
from reportlab.lib.colors import HexColor

router = APIRouter()


class NoteSection(BaseModel):
    heading: str
    points: List[str]


class AgenticStep(BaseModel):
    step: int
    concept: str
    explanation: str
    diagram: str
    animation: Optional[str] = None


class PDFRequest(BaseModel):
    video_id: str
    data: dict


@router.post("/generate-pdf")
async def generate_pdf(request: PDFRequest):
    """Generate a PDF from the analysis data."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=72,
        leftMargin=72,
        topMargin=72,
        bottomMargin=72
    )
    
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        spaceAfter=30,
        textColor=HexColor('#58a6ff')
    )
    
    heading_style = ParagraphStyle(
        'CustomHeading',
        parent=styles['Heading2'],
        fontSize=16,
        spaceBefore=20,
        spaceAfter=10,
        textColor=HexColor('#a371f7')
    )
    
    subheading_style = ParagraphStyle(
        'CustomSubheading',
        parent=styles['Heading3'],
        fontSize=13,
        spaceBefore=15,
        spaceAfter=8,
        textColor=HexColor('#3fb950')
    )
    
    body_style = ParagraphStyle(
        'CustomBody',
        parent=styles['Normal'],
        fontSize=11,
        spaceAfter=10,
        leading=16
    )
    
    bullet_style = ParagraphStyle(
        'CustomBullet',
        parent=styles['Normal'],
        fontSize=10,
        leftIndent=20,
        spaceAfter=5,
        leading=14
    )
    
    story = []
    
    story.append(Paragraph("YouTube Study Notes", title_style))
    story.append(Paragraph(f"Video ID: {request.video_id}", styles['Normal']))
    story.append(Spacer(1, 20))
    
    data = request.data
    
    if data.get('summary'):
        story.append(Paragraph("Summary", heading_style))
        story.append(Paragraph(data['summary'], body_style))
        story.append(Spacer(1, 15))
    
    notes = data.get('notes', [])
    if notes:
        story.append(Paragraph("Study Notes", heading_style))
        
        for section in notes:
            story.append(Paragraph(section.get('heading', ''), subheading_style))
            
            for point in section.get('points', []):
                story.append(Paragraph(f"• {point}", bullet_style))
        
        story.append(Spacer(1, 15))
    
    plan = data.get('agentic_plan', [])
    if plan:
        story.append(Paragraph("Learning Plan", heading_style))
        
        for step in plan:
            step_title = f"Step {step.get('step', '')}: {step.get('concept', '')}"
            story.append(Paragraph(step_title, subheading_style))
            story.append(Paragraph(step.get('explanation', ''), body_style))
            
            if step.get('animation'):
                story.append(Paragraph(
                    f"<i>Animation suggestion: {step['animation']}</i>",
                    bullet_style
                ))
            
            story.append(Spacer(1, 10))
    
    doc.build(story)
    
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=study-notes-{request.video_id}.pdf"
        }
    )
