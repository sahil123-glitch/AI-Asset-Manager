"""
AI Chat route for answering questions and generating diagrams.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from backend.services.ai_service import AIService
import os

router = APIRouter()


class ChatRequest(BaseModel):
    message: str
    context: Optional[str] = None
    request_type: str = "question"


class ChatResponse(BaseModel):
    response: str
    diagram: Optional[str] = None
    diagram_type: Optional[str] = None


@router.post("/chat", response_model=ChatResponse)
async def chat_with_ai(request: ChatRequest):
    """
    Chat with AI to ask questions or request diagrams/flowcharts.
    
    request_type can be:
    - "question": General question about the content
    - "diagram": Request a flowchart or diagram
    - "explain": Detailed explanation of a concept
    """
    if not AIService.check_api_key():
        raise HTTPException(
            status_code=503,
            detail={
                "error": "API key not configured",
                "details": "Please add GOOGLE_API_KEY to your Replit Secrets."
            }
        )
    
    if not request.message.strip():
        raise HTTPException(
            status_code=400,
            detail={"error": "Empty message", "details": "Please provide a message."}
        )
    
    try:
        import google.generativeai as genai
        genai.configure(api_key=os.environ.get("GOOGLE_API_KEY"))
        model = genai.GenerativeModel('gemini-2.5-flash')
        
        if request.request_type == "diagram":
            prompt = f"""You are a diagram expert. Create a Mermaid.js diagram for the following request.

User Request: {request.message}

{f"Context from video: {request.context[:2000]}" if request.context else ""}

Respond with a JSON object (no markdown, no code blocks):
{{
  "response": "Brief explanation of the diagram",
  "diagram": "Valid Mermaid.js code (flowchart TD, graph LR, sequenceDiagram, mindmap, etc.)",
  "diagram_type": "flowchart|sequence|mindmap|other"
}}

Make sure the Mermaid syntax is valid and properly formatted."""

        elif request.request_type == "explain":
            prompt = f"""You are an expert tutor. Provide a detailed, easy-to-understand explanation.

User Question: {request.message}

{f"Context from video: {request.context[:2000]}" if request.context else ""}

Respond with a JSON object (no markdown, no code blocks):
{{
  "response": "Your detailed explanation here (use simple language, examples, and analogies)",
  "diagram": null,
  "diagram_type": null
}}"""

        else:
            prompt = f"""You are a helpful study assistant. Answer the following question clearly and concisely.

User Question: {request.message}

{f"Context from video: {request.context[:2000]}" if request.context else ""}

Respond with a JSON object (no markdown, no code blocks):
{{
  "response": "Your helpful answer here",
  "diagram": null,
  "diagram_type": null
}}

If a diagram would help explain the answer, include valid Mermaid.js code in the diagram field."""

        response = model.generate_content(
            prompt,
            generation_config=genai.GenerationConfig(
                temperature=0.7,
                max_output_tokens=2048,
            )
        )
        
        import json
        import re
        
        text = response.text.strip()
        if text.startswith('```json'):
            text = text[7:]
        elif text.startswith('```'):
            text = text[3:]
        if text.endswith('```'):
            text = text[:-3]
        text = text.strip()
        
        try:
            result = json.loads(text)
        except json.JSONDecodeError:
            json_match = re.search(r'\{[\s\S]*\}', text)
            if json_match:
                try:
                    result = json.loads(json_match.group())
                except:
                    result = {"response": response.text, "diagram": None, "diagram_type": None}
            else:
                result = {"response": response.text, "diagram": None, "diagram_type": None}
        
        return ChatResponse(
            response=result.get("response", "I couldn't process that request."),
            diagram=result.get("diagram"),
            diagram_type=result.get("diagram_type")
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={"error": "Chat failed", "details": str(e)}
        )
