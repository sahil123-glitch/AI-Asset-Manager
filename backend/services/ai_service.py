"""
AI service for processing transcripts using Google Gemini.
Handles structured output generation for summaries, notes, and learning plans.
"""
import google.generativeai as genai
import os
import json
import re
from typing import Dict, Any, Optional


class AIService:
    """Service for AI-powered content analysis using Gemini."""
    
    def __init__(self):
        """Initialize the AI service with Gemini API."""
        api_key = os.environ.get("GOOGLE_API_KEY")
        if not api_key:
            raise ValueError(
                "GOOGLE_API_KEY not found in environment variables. "
                "Please add your Gemini API key to Replit Secrets."
            )
        genai.configure(api_key=api_key)
        self.model = genai.GenerativeModel('gemini-2.5-flash')
    
    def _create_analysis_prompt(self, transcript: str) -> str:
        """Create the structured prompt for video analysis."""
        return f"""You are an expert educational content analyzer and curriculum designer. 
Analyze the following YouTube video transcript and generate a comprehensive study guide.

TRANSCRIPT:
{transcript}

You MUST respond with a valid JSON object (no markdown, no code blocks, just pure JSON) with the following structure:

{{
  "summary": "A concise 5-8 line summary capturing the main points and key takeaways of the video content.",
  "notes": [
    {{
      "heading": "Section heading",
      "points": ["Key point 1", "Key point 2", "Key point 3"]
    }}
  ],
  "agentic_plan": [
    {{
      "step": 1,
      "concept": "Concept name",
      "explanation": "Detailed explanation of how to teach this concept step by step",
      "diagram": "Mermaid.js diagram code that visualizes this concept. Use flowchart, sequence, or mindmap syntax.",
      "animation": "Optional suggestion for an animation that would help visualize this concept"
    }}
  ]
}}

REQUIREMENTS:
1. Summary: Write a clear, concise summary (5-8 sentences) that captures the essence of the content.

2. Notes: Create 3-6 well-organized sections with:
   - Clear, descriptive headings
   - 3-5 bullet points per section
   - Exam-friendly, factual content
   - Key definitions, formulas, or concepts highlighted

3. Agentic Learning Plan: Design a step-by-step learning path (4-8 steps) that:
   - Breaks down the topic into digestible concepts
   - Orders concepts from foundational to advanced
   - Each step builds on previous knowledge
   - Includes practical Mermaid.js diagram code (flowchart TD, graph LR, or mindmap)
   - Suggests animations where visual motion would help understanding

4. Diagrams must be valid Mermaid.js syntax. Example formats:
   - flowchart TD
       A[Start] --> B[Process] --> C[End]
   - graph LR
       A --> B --> C
   - mindmap
       root((Topic))
         subtopic1
         subtopic2

Remember: Return ONLY valid JSON, no markdown formatting, no explanation text outside the JSON."""

    def _extract_json(self, text: str) -> Optional[Dict[str, Any]]:
        """Extract JSON from the AI response, handling various formats."""
        text = text.strip()
        
        if text.startswith('```json'):
            text = text[7:]
        elif text.startswith('```'):
            text = text[3:]
        if text.endswith('```'):
            text = text[:-3]
        text = text.strip()
        
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            pass
        
        json_match = re.search(r'\{[\s\S]*\}', text)
        if json_match:
            try:
                return json.loads(json_match.group())
            except json.JSONDecodeError:
                pass
        
        return None
    
    def analyze_transcript(self, transcript: str) -> Dict[str, Any]:
        """
        Analyze a transcript and generate structured study content.
        
        Args:
            transcript: The video transcript text
            
        Returns:
            Dictionary with summary, notes, and agentic_plan
        """
        prompt = self._create_analysis_prompt(transcript)
        
        try:
            response = self.model.generate_content(
                prompt,
                generation_config=genai.GenerationConfig(
                    temperature=0.7,
                    max_output_tokens=4096,
                )
            )
            
            result = self._extract_json(response.text)
            
            if result is None:
                return self._create_fallback_response(transcript[:500])
            
            if "summary" not in result:
                result["summary"] = "Summary could not be generated."
            if "notes" not in result:
                result["notes"] = []
            if "agentic_plan" not in result:
                result["agentic_plan"] = []
            
            return result
            
        except Exception as e:
            raise Exception(f"AI analysis failed: {str(e)}")
    
    def _create_fallback_response(self, transcript_preview: str) -> Dict[str, Any]:
        """Create a fallback response when JSON parsing fails."""
        return {
            "summary": f"The video discusses various topics. AI processing encountered formatting issues. Transcript preview: {transcript_preview}...",
            "notes": [
                {
                    "heading": "Content Overview",
                    "points": [
                        "The AI was unable to fully structure the content.",
                        "Please try again or check the video transcript manually.",
                        "The video may contain complex or unusual formatting."
                    ]
                }
            ],
            "agentic_plan": [
                {
                    "step": 1,
                    "concept": "Manual Review Recommended",
                    "explanation": "Due to processing limitations, we recommend reviewing the video content directly.",
                    "diagram": "flowchart TD\n    A[Watch Video] --> B[Take Notes] --> C[Review]",
                    "animation": None
                }
            ]
        }
    
    @staticmethod
    def check_api_key() -> bool:
        """Check if the API key is configured."""
        return bool(os.environ.get("GOOGLE_API_KEY"))
