"""
Transcript extraction service using youtube-transcript-api.
Handles fetching and cleaning YouTube video transcripts.
"""
from youtube_transcript_api import YouTubeTranscriptApi
from youtube_transcript_api._errors import (
    TranscriptsDisabled,
    NoTranscriptFound,
    VideoUnavailable
)
from typing import Tuple, Optional
import re


class TranscriptService:
    """Service for extracting and processing YouTube transcripts."""
    
    @staticmethod
    def extract_video_id(url_or_id: str) -> str:
        """
        Extract video ID from a YouTube URL or return the ID if already provided.
        Supports various YouTube URL formats.
        """
        patterns = [
            r'(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/embed/)([^&\n?#]+)',
            r'^([a-zA-Z0-9_-]{11})$'
        ]
        
        for pattern in patterns:
            match = re.search(pattern, url_or_id)
            if match:
                return match.group(1)
        
        return url_or_id
    
    @staticmethod
    def get_transcript(video_id: str) -> Tuple[str, Optional[str]]:
        """
        Fetch the transcript for a YouTube video.
        
        Args:
            video_id: The YouTube video ID
            
        Returns:
            Tuple of (transcript_text, error_message)
            If successful, error_message is None
        """
        try:
            clean_id = TranscriptService.extract_video_id(video_id)
            
            api = YouTubeTranscriptApi()
            transcript_list = list(api.list(clean_id))
            
            selected_transcript = None
            for transcript in transcript_list:
                if transcript.language_code == 'en' and not transcript.is_generated:
                    selected_transcript = transcript
                    break
            
            if not selected_transcript:
                for transcript in transcript_list:
                    if transcript.language_code == 'en':
                        selected_transcript = transcript
                        break
            
            if not selected_transcript and transcript_list:
                selected_transcript = transcript_list[0]
            
            if not selected_transcript:
                return "", "No transcript available for this video."
            
            transcript_data = api.fetch(clean_id, languages=[selected_transcript.language_code])
            
            full_text = " ".join([
                entry.text.replace('\n', ' ').strip()
                for entry in transcript_data
            ])
            
            full_text = re.sub(r'\s+', ' ', full_text).strip()
            
            return full_text, None
            
        except TranscriptsDisabled:
            return "", "Transcripts are disabled for this video."
        except NoTranscriptFound:
            return "", "No transcript found for this video."
        except VideoUnavailable:
            return "", "This video is unavailable or does not exist."
        except Exception as e:
            return "", f"Error fetching transcript: {str(e)}"
    
    @staticmethod
    def get_transcript_entries(video_id: str):
        """
        Get transcript as list of {text, start, duration} entries for the sidebar.
        Returns empty list on any error.
        """
        try:
            clean_id = TranscriptService.extract_video_id(video_id)
            api = YouTubeTranscriptApi()
            transcript_list = list(api.list(clean_id))

            selected_transcript = None
            for transcript in transcript_list:
                if transcript.language_code == 'en' and not transcript.is_generated:
                    selected_transcript = transcript
                    break
            if not selected_transcript:
                for transcript in transcript_list:
                    if transcript.language_code == 'en':
                        selected_transcript = transcript
                        break
            if not selected_transcript and transcript_list:
                selected_transcript = transcript_list[0]
            if not selected_transcript:
                return []

            transcript_data = api.fetch(clean_id, languages=[selected_transcript.language_code])
            return [
                {
                    "text": entry.text.replace('\n', ' ').strip(),
                    "start": entry.start,
                    "duration": entry.duration
                }
                for entry in transcript_data
            ]
        except Exception as e:
            print(f"[transcript] Error getting entries: {e}")
            return []

    @staticmethod
    def truncate_transcript(text: str, max_chars: int = 30000) -> str:
        """
        Truncate transcript to avoid exceeding API limits.
        Tries to break at sentence boundaries.
        """
        if len(text) <= max_chars:
            return text
        
        truncated = text[:max_chars]
        last_period = truncated.rfind('.')
        
        if last_period > max_chars * 0.8:
            return truncated[:last_period + 1]
        
        return truncated + "..."
