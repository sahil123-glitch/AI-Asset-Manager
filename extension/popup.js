/**
 * StudyTube AI - Popup Script
 * Handles UI interactions and opens the side panel
 */

const DEFAULT_BACKEND_URL = 'https://ai-asset-manager-patil26.replit.app';

document.addEventListener('DOMContentLoaded', () => {
  initUI();
  checkCurrentTab();
});

let currentVideoId = null;
let backendUrl = DEFAULT_BACKEND_URL;

/**
 * Initialize UI event listeners
 */
function initUI() {
  // Settings
  document.getElementById('settings-btn').addEventListener('click', toggleSettings);
  document.getElementById('close-settings').addEventListener('click', toggleSettings);
  document.getElementById('save-settings').addEventListener('click', saveSettings);
  
  // Load saved settings
  chrome.storage.sync.get(['backendUrl', 'autoShowPanel', 'autoAnalyze'], (result) => {
    backendUrl = result.backendUrl || DEFAULT_BACKEND_URL;
    document.getElementById('backend-url').value = backendUrl;
    document.getElementById('auto-show-panel').checked = result.autoShowPanel !== false;
    document.getElementById('auto-analyze').checked = result.autoAnalyze === true;
  });
  
  // Action buttons
  document.getElementById('open-panel').addEventListener('click', openSidePanel);
  document.getElementById('retry-btn').addEventListener('click', () => checkCurrentTab());
}

/**
 * Check if current tab is a YouTube video
 */
async function checkCurrentTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab.url || !tab.url.includes('youtube.com/watch')) {
      showNotYouTubeState();
      return;
    }
    
    // Get video info from content script
    chrome.tabs.sendMessage(tab.id, { action: 'getVideoInfo' }, (response) => {
      if (chrome.runtime.lastError || !response) {
        // Content script might not be loaded, extract from URL
        const urlParams = new URLSearchParams(new URL(tab.url).search);
        currentVideoId = urlParams.get('v');
        if (currentVideoId) {
          updateVideoInfo(tab.title.replace(' - YouTube', ''));
          showActionButtons();
        } else {
          showNotYouTubeState();
        }
        return;
      }
      
      if (response.isYouTubeVideo) {
        currentVideoId = response.videoId;
        updateVideoInfo(response.videoTitle);
        showActionButtons();
      } else {
        showNotYouTubeState();
      }
    });
  } catch (error) {
    console.error('Error checking tab:', error);
    showError('Could not detect video. Please refresh the YouTube page.');
  }
}

/**
 * Update video info display
 */
function updateVideoInfo(title) {
  const titleEl = document.getElementById('video-title');
  titleEl.textContent = title || 'YouTube Video';
}

/**
 * Toggle settings panel
 */
function toggleSettings() {
  const panel = document.getElementById('settings-panel');
  panel.classList.toggle('hidden');
}

/**
 * Save settings
 */
function saveSettings() {
  const url = document.getElementById('backend-url').value.trim();
  const autoShowPanel = document.getElementById('auto-show-panel').checked;
  const autoAnalyze = document.getElementById('auto-analyze').checked;
  backendUrl = url;
  
  chrome.storage.sync.set({ 
    backendUrl: url,
    autoShowPanel: autoShowPanel,
    autoAnalyze: autoAnalyze
  }, () => {
    toggleSettings();
    showToast('Settings saved!');
  });
}

/**
 * Open the side panel on the current YouTube page
 */
async function openSidePanel() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (tab.url && tab.url.includes('youtube.com/watch')) {
      chrome.tabs.sendMessage(tab.id, { action: 'openPanel' }, (response) => {
        if (chrome.runtime.lastError) {
          showToast('Please refresh the YouTube page first');
        } else {
          window.close();
        }
      });
    }
  } catch (error) {
    console.error('Error opening panel:', error);
    showError('Could not open panel. Please refresh the page.');
  }
}

/**
 * Show toast notification
 */
function showToast(message) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  
  setTimeout(() => toast.remove(), 2000);
}

/**
 * UI State Management
 */
function showNotYouTubeState() {
  hide('video-info');
  hide('action-buttons');
  hide('error-state');
  hide('config-warning');
  show('not-youtube');
}

function showActionButtons() {
  hide('not-youtube');
  hide('error-state');
  show('video-info');
  show('action-buttons');
  
  // Check if backend URL is configured
  chrome.storage.sync.get(['backendUrl'], (result) => {
    if (!result.backendUrl || !result.backendUrl.trim()) {
      show('config-warning');
    } else {
      hide('config-warning');
    }
  });
}

function showError(message) {
  hide('action-buttons');
  show('error-state');
  document.getElementById('error-message').textContent = message;
}

function show(id) {
  document.getElementById(id).classList.remove('hidden');
}

function hide(id) {
  document.getElementById(id).classList.add('hidden');
}
