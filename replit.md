# StudyTube AI

## Overview

StudyTube AI is a YouTube-focused learning platform with a Chrome extension and web dashboard. The platform is designed specifically around YouTube video content. Core features:

- **AI YouTube Analysis**: Transcribe and summarize YouTube videos using Google Gemini AI
- **AI Chat**: Ask questions about analyzed video content
- **AI Flashcards**: Create study flashcard decks from video content
- **My Notes**: Gallery of saved study materials organized by source
- **Export Features**: Generate PDF study guides and presentation slides from specific YouTube videos (not general-purpose tools)

The system uses Google's Gemini AI to analyze video content and generate study materials. Firebase Authentication with Google sign-in handles user authentication.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Dual-Server Architecture
The application runs two servers concurrently:
- **Node.js/Express Frontend Server** (port 5000): Serves the React web application and proxies API requests to the Python backend
- **Python FastAPI Backend** (port 5002, bound to 127.0.0.1): Handles video transcript extraction and AI-powered content generation. Auto-restarts on crash. Health-checked before accepting proxy traffic.

The Node.js server spawns the Python backend as a child process on startup and uses `http-proxy-middleware` to forward `/api` requests to the Python service.

### Frontend Stack
- **React + TypeScript** with Vite for development and building
- **Tailwind CSS** with a dark IDE-inspired theme using CSS variables
- **shadcn/ui components** (Radix primitives) for consistent UI elements
- **TanStack Query** for server state management
- **Wouter** for client-side routing

### Backend Stack
- **FastAPI** for the REST API with automatic OpenAPI documentation
- **youtube-transcript-api** for extracting video transcripts
- **Google Generative AI (Gemini 2.5 Flash)** for content analysis
- **ReportLab** for PDF generation

### Chrome Extension
A separate extension in `/extension` directory that:
- Runs content scripts on YouTube video pages to extract video IDs
- Provides a popup UI for triggering analysis
- Communicates with the backend API via configurable URL
- Renders Mermaid diagrams for visual learning aids

### Data Flow
1. User provides YouTube video ID (via extension or web interface)
2. Backend extracts transcript using youtube-transcript-api
3. Transcript sent to Gemini AI with structured prompts
4. AI returns JSON with summary, notes sections, and learning plan with diagram suggestions
5. Frontend renders content with expandable sections, mind map visualization
6. User can download PDF study materials, generate presentation slides, or ask AI follow-up questions
7. All export features (PDF, Presentation) work only with analyzed YouTube video content - not general purpose

### Removed Features (Scope Reduction)
- AI Book Library: Removed to focus on YouTube content
- AI Math/Homework: Removed to focus on YouTube content
- Subscriptions/Pricing: Removed as not in current scope

### API Endpoints
- **POST /api/analyze-video**: Analyze YouTube video and generate study materials
- **GET /api/health**: Check API health and configuration status
- **POST /api/generate-pdf**: Export analysis results to downloadable PDF
- **POST /api/chat**: Ask AI questions about video content and generate diagrams

### Database Schema
Uses Drizzle ORM with PostgreSQL. Currently defines a basic users table for future authentication features. The database connection requires `DATABASE_URL` environment variable.

## External Dependencies

### Required API Keys
- **GOOGLE_API_KEY**: Google Gemini API key for AI content generation. Must be added to Replit Secrets. Get from https://makersuite.google.com/app/apikey

### Database
- **PostgreSQL**: Required for Drizzle ORM. Provision via Replit's database feature to set `DATABASE_URL`

### Third-Party Services
- **YouTube Transcript API**: Fetches video captions/transcripts (no API key needed)
- **Mermaid.js**: Client-side diagram rendering loaded via CDN

### Key Python Dependencies
- fastapi, uvicorn (web server)
- google-generativeai (Gemini AI SDK)
- youtube-transcript-api (transcript extraction)
- reportlab (PDF generation)

### Key Node.js Dependencies
- express, http-proxy-middleware (server and API proxy)
- @tanstack/react-query (data fetching)
- drizzle-orm, drizzle-zod (database ORM)
- Various @radix-ui packages (UI primitives)