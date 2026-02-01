/**
 * YouTube Study Assistant - Background Service Worker
 * Handles communication between popup and content scripts
 */

const BACKEND_URL = 'REPLACE_WITH_YOUR_REPLIT_URL';

chrome.runtime.onInstalled.addListener(() => {
  console.log('YouTube Study Assistant installed');
  
  chrome.storage.local.set({
    backendUrl: BACKEND_URL,
    analysisHistory: []
  });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyzeVideo') {
    analyzeVideo(request.videoId, request.backendUrl)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.action === 'getBackendUrl') {
    chrome.storage.local.get(['backendUrl'], (result) => {
      sendResponse({ backendUrl: result.backendUrl || BACKEND_URL });
    });
    return true;
  }
  
  if (request.action === 'setBackendUrl') {
    chrome.storage.local.set({ backendUrl: request.url }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (request.action === 'videoChanged') {
    console.log('Video changed:', request.videoId);
  }
});

async function analyzeVideo(videoId, backendUrl) {
  const url = backendUrl || BACKEND_URL;
  
  const response = await fetch(`${url}/api/analyze-video`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ video_id: videoId })
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail?.error || errorData.detail || 'Analysis failed');
  }
  
  return response.json();
}
