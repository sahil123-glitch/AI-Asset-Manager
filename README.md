# YouTube Study Assistant

An AI-powered Chrome extension that generates summaries, study notes, and step-by-step learning plans from YouTube videos using Google's Gemini AI.

## Features

- **Smart Summary**: Get a concise 5-8 line summary of any YouTube video
- **Structured Notes**: Exam-friendly study notes with headings and bullet points
- **Agentic Learning Plan**: Step-by-step learning path with diagram suggestions
- **Mermaid Diagrams**: Visual diagrams rendered directly in the extension
- **PDF Export**: Download your study materials as a PDF

## Architecture

```
┌─────────────────────┐         ┌─────────────────────┐
│   Chrome Extension  │ ──────► │   FastAPI Backend   │
│   (popup + content) │         │   (Python)          │
└─────────────────────┘         └─────────────────────┘
                                         │
                                         ▼
                                ┌─────────────────────┐
                                │   Gemini AI API     │
                                │   (Google)          │
                                └─────────────────────┘
```

## Setup Instructions

### 1. Configure API Key

Add your Google Gemini API key to Replit Secrets:

1. Click the "Secrets" tab in the left sidebar
2. Add a new secret with key: `GOOGLE_API_KEY`
3. Get your API key from: https://makersuite.google.com/app/apikey

### 2. Run the Application

The application runs both:
- **Python Backend** (FastAPI) on port 5001
- **Node.js Frontend** on port 5000

Click the "Run" button or execute:
```bash
./start.sh
```

### 3. Install Chrome Extension

1. Open Chrome and navigate to `chrome://extensions`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select the `extension` folder from this project

### 4. Configure Extension

1. Click the extension icon in Chrome
2. Click the Settings (gear) icon
3. Enter your Replit backend URL (shown on the web page)
4. Click "Save Settings"

### 5. Use the Extension

1. Navigate to any YouTube video
2. Click the extension icon
3. Click "Generate Study Materials"
4. View Summary, Notes, and Learning Plan tabs
5. Download as PDF if needed

## API Endpoints

### POST /api/analyze-video

Analyze a YouTube video and generate study materials.

**Request:**
```json
{
  "video_id": "dQw4w9WgXcQ"
}
```

**Response:**
```json
{
  "summary": "...",
  "notes": [
    {
      "heading": "Section Title",
      "points": ["Point 1", "Point 2"]
    }
  ],
  "agentic_plan": [
    {
      "step": 1,
      "concept": "Concept Name",
      "explanation": "...",
      "diagram": "flowchart TD\n  A --> B",
      "animation": "Optional animation suggestion"
    }
  ]
}
```

### GET /api/health

Check API health and configuration status.

### POST /api/generate-pdf

Generate a PDF from analysis results.

## Project Structure

```
├── backend/                 # Python FastAPI backend
│   ├── main.py             # Application entry point
│   ├── routes/
│   │   ├── analyze.py      # Video analysis endpoint
│   │   └── pdf.py          # PDF generation endpoint
│   ├── services/
│   │   ├── transcript_service.py  # YouTube transcript extraction
│   │   └── ai_service.py          # Gemini AI processing
│   └── models/
│       └── schemas.py      # Pydantic models
├── extension/              # Chrome extension files
│   ├── manifest.json       # Extension manifest (V3)
│   ├── popup.html/css/js   # Extension popup UI
│   ├── content.js          # YouTube content script
│   ├── background.js       # Service worker
│   └── icons/              # Extension icons
├── client/                 # React frontend (testing UI)
└── server/                 # Node.js server (proxies to Python)
```

## Technologies Used

- **Backend**: Python, FastAPI, Uvicorn
- **AI**: Google Gemini (gemini-2.5-flash)
- **Transcript**: youtube-transcript-api
- **PDF**: ReportLab
- **Frontend**: React, Tailwind CSS, Shadcn UI
- **Extension**: Manifest V3, Mermaid.js

## Troubleshooting

### "API key not configured"
Make sure you've added `GOOGLE_API_KEY` to Replit Secrets.

### "Transcript unavailable"
Some videos don't have transcripts (live streams, music videos, etc.)

### Extension not working
1. Make sure the backend is running
2. Verify the backend URL in extension settings
3. Check that you're on a YouTube video page

## License

MIT License - Feel free to use this for your college projects!
