/**
 * StudyTube AI - Background Service Worker
 * Handles ALL backend API calls on behalf of content.js
 * 
 * ARCHITECTURE: content.js sends messages here, background.js makes fetch calls,
 * then returns results back to content.js. This avoids YouTube CSP/CORS issues.
 */

const DEFAULT_BACKEND_URL = 'https://ai-asset-manager-patil26.replit.app';

chrome.runtime.onInstalled.addListener(() => {
  console.log('[StudyTube BG] Extension installed');
  chrome.storage.sync.get(['autoShowPanel', 'autoAnalyze', 'backendUrl'], (result) => {
    const updates = {};
    if (result.autoShowPanel === undefined) {
      updates.autoShowPanel = true;
    }
    if (result.autoAnalyze === undefined) {
      updates.autoAnalyze = false;
    }
    if (!result.backendUrl) {
      updates.backendUrl = DEFAULT_BACKEND_URL;
    }
    if (Object.keys(updates).length > 0) {
      chrome.storage.sync.set(updates);
    }
  });
});

async function getBackendUrl() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['backendUrl'], (result) => {
      resolve(result.backendUrl || DEFAULT_BACKEND_URL);
    });
  });
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('[StudyTube BG] Received message:', request.action);

  if (request.action === 'analyzeVideo') {
    handleAnalyzeVideo(request.videoId)
      .then(data => {
        console.log('[StudyTube BG] Analysis success for video:', request.videoId);
        sendResponse({ success: true, data });
      })
      .catch(error => {
        console.error('[StudyTube BG] Analysis error:', error.message);
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }

  if (request.action === 'chatMessage') {
    handleChatMessage(request.message, request.context, request.requestType)
      .then(data => {
        console.log('[StudyTube BG] Chat response received');
        sendResponse({ success: true, data });
      })
      .catch(error => {
        console.error('[StudyTube BG] Chat error:', error.message);
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }

  if (request.action === 'getBackendUrl') {
    getBackendUrl().then(url => {
      sendResponse({ backendUrl: url });
    });
    return true;
  }
  
  if (request.action === 'setBackendUrl') {
    chrome.storage.sync.set({ backendUrl: request.url }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});

async function handleAnalyzeVideo(videoId) {
  const backendUrl = await getBackendUrl();
  console.log('[StudyTube BG] Fetching analysis from:', backendUrl);

  const response = await fetch(`${backendUrl}/api/analyze-video`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ video_id: videoId })
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMsg = errorData.detail?.error || errorData.detail || `Server error (${response.status})`;
    throw new Error(errorMsg);
  }
  
  return response.json();
}

async function handleChatMessage(message, context, requestType) {
  const backendUrl = await getBackendUrl();
  console.log('[StudyTube BG] Sending chat message to:', backendUrl);

  const response = await fetch(`${backendUrl}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: message,
      context: context || '',
      request_type: requestType || 'question'
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMsg = errorData.detail?.error || errorData.detail || `Chat failed (${response.status})`;
    throw new Error(errorMsg);
  }

  return response.json();
}
