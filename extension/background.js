/**
 * StudyTube AI - Background Service Worker
 * Handles communication between popup and content scripts
 */

const DEFAULT_BACKEND_URL = 'https://ai-asset-manager-patil26.replit.app';

chrome.runtime.onInstalled.addListener(() => {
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

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyzeVideo') {
    chrome.storage.sync.get(['backendUrl'], (result) => {
      const backendUrl = result.backendUrl || DEFAULT_BACKEND_URL;
      analyzeVideo(request.videoId, backendUrl)
        .then(data => sendResponse({ success: true, data }))
        .catch(error => sendResponse({ success: false, error: error.message }));
    });
    return true;
  }
  
  if (request.action === 'getBackendUrl') {
    chrome.storage.sync.get(['backendUrl'], (result) => {
      sendResponse({ backendUrl: result.backendUrl || DEFAULT_BACKEND_URL });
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

async function analyzeVideo(videoId, backendUrl) {
  const response = await fetch(`${backendUrl}/api/analyze-video`, {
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
