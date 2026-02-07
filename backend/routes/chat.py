"""
AI Chat route for answering questions and generating diagrams.
Fully defensive - never returns 502.
"""
from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional
from backend.services.ai_service import AIService
import os
import traceback

router = APIRouter()


class ChatRequest(BaseModel):
    message: str
    context: Optional[str] = None
    request_type: str = "question"


class ChatResponse(BaseModel):
    response: str
    diagram: Optional[str] = None
    diagram_type: Optional[str] = None


@router.post("/chat")
async def chat_with_ai(request: ChatRequest):
    """
    Chat with AI about video content.
    Fully wrapped in try/catch - never crashes.
    """
    try:
        print(f"[chat] Request received (type: {request.request_type}, message length: {len(request.message)})")

        if not AIService.check_api_key():
            print("[chat] ERROR: API key not configured")
            return JSONResponse(
                status_code=200,
                content={
                    "response": "AI service is not configured. Please add the API key in settings.",
                    "diagram": None,
                    "diagram_type": None
                }
            )

        message = request.message.strip()
        if not message:
            return ChatResponse(
                response="Please provide a message or question.",
                diagram=None,
                diagram_type=None
            )

        context = (request.context or "")[:3000]

        print(f"[chat] Calling Gemini AI...")
        try:
            import google.generativeai as genai
            import json
            import re

            genai.configure(api_key=os.environ.get("GOOGLE_API_KEY"))
            model = genai.GenerativeModel('gemini-2.5-flash')

            if request.request_type == "diagram":
                prompt = f"""You are a diagram expert. Create a Mermaid.js diagram for the following request.

User Request: {message}

{f"Context from video: {context}" if context else ""}

Respond with a JSON object (no markdown, no code blocks):
{{
  "response": "Brief explanation of the diagram",
  "diagram": "Valid Mermaid.js code",
  "diagram_type": "flowchart|sequence|mindmap|other"
}}"""
            elif request.request_type == "explain":
                prompt = f"""You are an expert tutor. Provide a detailed, easy-to-understand explanation.

User Question: {message}

{f"Context from video: {context}" if context else ""}

Respond with a JSON object (no markdown, no code blocks):
{{
  "response": "Your detailed explanation here",
  "diagram": null,
  "diagram_type": null
}}"""
            else:
                prompt = f"""You are a helpful study assistant. Answer the following question clearly and concisely.

User Question: {message}

{f"Context from video: {context}" if context else ""}

Respond with a JSON object (no markdown, no code blocks):
{{
  "response": "Your helpful answer here",
  "diagram": null,
  "diagram_type": null
}}"""

            response = model.generate_content(
                prompt,
                generation_config=genai.GenerationConfig(
                    temperature=0.7,
                    max_output_tokens=2048,
                )
            )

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
                    except Exception:
                        result = {"response": response.text, "diagram": None, "diagram_type": None}
                else:
                    result = {"response": response.text, "diagram": None, "diagram_type": None}

            print("[chat] Gemini response received successfully")
            return ChatResponse(
                response=result.get("response", "I couldn't process that request."),
                diagram=result.get("diagram"),
                diagram_type=result.get("diagram_type")
            )

        except Exception as ai_error:
            print(f"[chat] Gemini AI error: {ai_error}")
            return ChatResponse(
                response="I'm unable to generate a response right now. Please try again in a moment.",
                diagram=None,
                diagram_type=None
            )

    except Exception as e:
        print(f"[chat] UNHANDLED ERROR: {e}")
        traceback.print_exc()
        return JSONResponse(
            status_code=200,
            content={
                "response": "An unexpected error occurred. Please try again.",
                "diagram": None,
                "diagram_type": None
            }
        )
