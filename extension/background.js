/**
 * StudyTube AI - Background Service Worker
 * Handles communication between popup and content scripts
 */

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(['autoShowPanel', 'autoAnalyze'], (result) => {
    if (result.autoShowPanel === undefined) {
      chrome.storage.sync.set({
        autoShowPanel: true,
        autoAnalyze: false
      });
    }
  });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyzeVideo') {
    chrome.storage.sync.get(['backendUrl'], (result) => {
      const backendUrl = result.backendUrl;
      if (!backendUrl) {
        sendResponse({ success: false, error: 'Backend URL not configured. Please set it in extension settings.' });
        return;
      }
      analyzeVideo(request.videoId, backendUrl)
        .then(data => sendResponse({ success: true, data }))
        .catch(error => sendResponse({ success: false, error: error.message }));
    });
    return true;
  }
  
  if (request.action === 'getBackendUrl') {
    chrome.storage.sync.get(['backendUrl'], (result) => {
      sendResponse({ backendUrl: result.backendUrl || '' });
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
