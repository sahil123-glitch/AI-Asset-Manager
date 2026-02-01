"""
AI service for processing transcripts using Google Gemini.
Handles structured output generation for summaries, notes, and learning plans.
Intelligently detects video category and suggests appropriate visualizations.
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
        """Create the structured prompt for video analysis with smart diagram detection."""
        return f"""You are an expert educational content analyzer and curriculum designer.
Analyze the following YouTube video transcript and generate a comprehensive study guide.

TRANSCRIPT:
{transcript}

IMPORTANT: First, detect the VIDEO CATEGORY from these options:
- BUSINESS: Videos about finance, investing, analytics, marketing, sales, metrics, KPIs
- EDUCATIONAL: Videos about learning, tutorials, classifications, concepts, academic topics
- TECHNICAL: Videos about programming, software, engineering, architecture
- MOTIVATIONAL: Videos about self-improvement, productivity, mindset
- NEWS: Current events, analysis, commentary
- ENTERTAINMENT: Reviews, vlogs, general content

Based on the detected category, suggest APPROPRIATE VISUALIZATIONS:
- BUSINESS videos → Prefer: pie charts, bar graphs, line charts, comparison tables
- EDUCATIONAL videos → Prefer: flowcharts, mind maps, hierarchical diagrams, classification trees
- TECHNICAL videos → Prefer: sequence diagrams, architecture diagrams, flowcharts
- MOTIVATIONAL videos → Prefer: mind maps, journey diagrams, timeline charts
- NEWS videos → Prefer: timeline diagrams, relationship maps
- ENTERTAINMENT videos → Prefer: simple summaries, key points lists

You MUST respond with a valid JSON object (no markdown, no code blocks, just pure JSON):

{{
  "video_category": "BUSINESS | EDUCATIONAL | TECHNICAL | MOTIVATIONAL | NEWS | ENTERTAINMENT",
  "summary": "A concise 5-8 line summary capturing the main points and key takeaways.",
  "key_insights": [
    "Insight 1 - most important takeaway",
    "Insight 2 - second key point",
    "Insight 3 - third key point"
  ],
  "notes": [
    {{
      "heading": "Section heading",
      "points": ["Key point 1", "Key point 2", "Key point 3"]
    }}
  ],
  "suggested_diagrams": [
    {{
      "type": "pie_chart | bar_chart | flowchart | mindmap | sequence | timeline",
      "title": "Diagram title",
      "description": "What this diagram shows",
      "mermaid_code": "Valid Mermaid.js code for the diagram",
      "data_points": ["Optional: numerical data for charts"]
    }}
  ],
  "agentic_plan": [
    {{
      "step": 1,
      "concept": "Concept name",
      "explanation": "Detailed explanation of how to learn this concept",
      "diagram": "Mermaid.js diagram code that visualizes this concept",
      "animation": "Optional animation suggestion"
    }}
  ]
}}

DIAGRAM GENERATION RULES:
1. For BUSINESS videos with statistics/percentages:
   - Create pie charts: pie title "Title" "Label1" : 30 "Label2" : 70
   - Create bar charts using xychart-beta
   
2. For EDUCATIONAL videos with classifications:
   - Create flowcharts: flowchart TD / A[Start] --> B[Step] --> C[End]
   - Create mind maps: mindmap root((Topic)) Branch1 Branch2
   
3. For TECHNICAL videos:
   - Create sequence diagrams: sequenceDiagram participant A / A->>B: Message
   - Create architecture flowcharts

4. Always generate at least 2-3 relevant diagrams based on content.
5. Diagrams MUST be valid Mermaid.js syntax.
6. Extract actual numbers/percentages from the transcript for charts.

Remember: Return ONLY valid JSON, no markdown formatting."""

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
            Dictionary with summary, notes, diagrams, and agentic_plan
        """
        prompt = self._create_analysis_prompt(transcript)
        
        try:
            response = self.model.generate_content(
                prompt,
                generation_config=genai.GenerationConfig(
                    temperature=0.7,
                    max_output_tokens=8192,
                )
            )
            
            result = self._extract_json(response.text)
            
            if result is None:
                return self._create_fallback_response(transcript[:500])
            
            # Ensure all required fields exist
            if "video_category" not in result:
                result["video_category"] = "EDUCATIONAL"
            if "summary" not in result:
                result["summary"] = "Summary could not be generated."
            if "key_insights" not in result:
                result["key_insights"] = []
            if "notes" not in result:
                result["notes"] = []
            if "suggested_diagrams" not in result:
                result["suggested_diagrams"] = []
            if "agentic_plan" not in result:
                result["agentic_plan"] = []
            
            return result
            
        except Exception as e:
            raise Exception(f"AI analysis failed: {str(e)}")
    
    def _create_fallback_response(self, transcript_preview: str) -> Dict[str, Any]:
        """Create a fallback response when JSON parsing fails."""
        return {
            "video_category": "EDUCATIONAL",
            "summary": f"The video discusses various topics. AI processing encountered formatting issues. Transcript preview: {transcript_preview}...",
            "key_insights": [
                "Content analysis in progress",
                "Please try again for better results"
            ],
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
            "suggested_diagrams": [
                {
                    "type": "flowchart",
                    "title": "Content Flow",
                    "description": "Basic content structure",
                    "mermaid_code": "flowchart TD\n    A[Watch Video] --> B[Take Notes] --> C[Review]",
                    "data_points": []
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
    
    def generate_chat_response(self, message: str, context: str, request_type: str = "question") -> Dict[str, Any]:
        """
        Generate a chat response with optional diagram generation.
        
        Args:
            message: User's question or request
            context: Video context (summary, notes, etc.)
            request_type: Type of request (question, diagram, explain)
            
        Returns:
            Dictionary with response and optional diagram
        """
        if request_type == "diagram":
            prompt = f"""Based on this context about a video:
{context}

User request: {message}

Generate an appropriate diagram. Analyze what type of visualization would be best:
- For data/statistics: Use pie chart or bar chart
- For processes/flows: Use flowchart
- For hierarchies/concepts: Use mindmap
- For sequences/steps: Use sequence diagram

Respond with JSON:
{{
    "response": "Brief explanation of the diagram",
    "diagram_type": "pie_chart | bar_chart | flowchart | mindmap | sequence",
    "diagram": "Valid Mermaid.js code"
}}"""
        else:
            prompt = f"""Based on this context about a video:
{context}

User question: {message}

Provide a helpful, concise answer. If the question would benefit from a diagram, include one.

Respond with JSON:
{{
    "response": "Your detailed answer",
    "diagram_type": null or "flowchart | mindmap | etc if relevant",
    "diagram": null or "Mermaid.js code if relevant"
}}"""
        
        try:
            response = self.model.generate_content(
                prompt,
                generation_config=genai.GenerationConfig(
                    temperature=0.7,
                    max_output_tokens=2048,
                )
            )
            
            result = self._extract_json(response.text)
            
            if result is None:
                return {
                    "response": response.text,
                    "diagram_type": None,
                    "diagram": None
                }
            
            return result
            
        except Exception as e:
            return {
                "response": f"I encountered an error: {str(e)}",
                "diagram_type": None,
                "diagram": None
            }
    
    @staticmethod
    def check_api_key() -> bool:
        """Check if the API key is configured."""
        return bool(os.environ.get("GOOGLE_API_KEY"))
