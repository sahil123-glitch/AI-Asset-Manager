/**
 * YouTube Study Assistant - Popup Script
 * Handles UI interactions and API communication
 */

document.addEventListener('DOMContentLoaded', () => {
  initMermaid();
  initUI();
  checkCurrentTab();
});

let currentVideoId = null;
let analysisData = null;
let backendUrl = '';

/**
 * Initialize Mermaid diagram renderer
 */
function initMermaid() {
  mermaid.initialize({
    startOnLoad: false,
    theme: 'dark',
    themeVariables: {
      primaryColor: '#21262d',
      primaryTextColor: '#f0f6fc',
      primaryBorderColor: '#58a6ff',
      lineColor: '#58a6ff',
      secondaryColor: '#161b22',
      tertiaryColor: '#0d1117'
    },
    flowchart: {
      htmlLabels: true,
      curve: 'basis'
    }
  });
}

/**
 * Initialize UI event listeners
 */
function initUI() {
  // Settings
  document.getElementById('settings-btn').addEventListener('click', toggleSettings);
  document.getElementById('close-settings').addEventListener('click', toggleSettings);
  document.getElementById('save-settings').addEventListener('click', saveSettings);
  
  // Load saved backend URL
  chrome.storage.local.get(['backendUrl'], (result) => {
    backendUrl = result.backendUrl || '';
    document.getElementById('backend-url').value = backendUrl;
  });
  
  // Action buttons
  document.getElementById('generate-all').addEventListener('click', () => analyzeVideo());
  document.getElementById('btn-summary').addEventListener('click', () => analyzeAndShowSection('summary'));
  document.getElementById('btn-notes').addEventListener('click', () => analyzeAndShowSection('notes'));
  document.getElementById('btn-visual').addEventListener('click', () => analyzeAndShowSection('plan'));
  document.getElementById('btn-download').addEventListener('click', downloadPDF);
  document.getElementById('retry-btn').addEventListener('click', () => analyzeVideo());
  
  // Tabs
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });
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
  backendUrl = url;
  
  chrome.storage.local.set({ backendUrl: url }, () => {
    toggleSettings();
    showToast('Settings saved!');
  });
}

/**
 * Show toast notification
 */
function showToast(message) {
  // Simple toast implementation
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.style.cssText = `
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: #3fb950;
    color: white;
    padding: 10px 20px;
    border-radius: 6px;
    font-size: 13px;
    z-index: 1000;
    animation: fadeIn 0.2s ease;
  `;
  toast.textContent = message;
  document.body.appendChild(toast);
  
  setTimeout(() => toast.remove(), 2000);
}

/**
 * Analyze video and optionally show specific section
 */
async function analyzeAndShowSection(section) {
  await analyzeVideo();
  if (analysisData) {
    switchTab(section);
  }
}

/**
 * Main analysis function
 */
async function analyzeVideo() {
  if (!currentVideoId) {
    showError('No video ID found. Please open a YouTube video.');
    return;
  }
  
  if (!backendUrl) {
    showError('Please configure the backend URL in settings first.');
    toggleSettings();
    return;
  }
  
  showLoading();
  
  try {
    const response = await fetch(`${backendUrl}/api/analyze-video`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ video_id: currentVideoId })
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail?.error || errorData.detail?.details || 'Analysis failed');
    }
    
    analysisData = await response.json();
    renderResults(analysisData);
    showResults();
    
  } catch (error) {
    console.error('Analysis error:', error);
    showError(error.message || 'Failed to analyze video. Please try again.');
  }
}

/**
 * Render analysis results
 */
function renderResults(data) {
  // Summary
  document.getElementById('summary-content').textContent = data.summary || 'No summary available.';
  
  // Notes
  const notesContainer = document.getElementById('notes-content');
  notesContainer.innerHTML = '';
  
  (data.notes || []).forEach(section => {
    const noteEl = document.createElement('div');
    noteEl.className = 'note-section';
    noteEl.innerHTML = `
      <h4 class="note-heading">${escapeHtml(section.heading)}</h4>
      <ul class="note-points">
        ${(section.points || []).map(point => `<li>${escapeHtml(point)}</li>`).join('')}
      </ul>
    `;
    notesContainer.appendChild(noteEl);
  });
  
  // Learning Plan
  const planContainer = document.getElementById('plan-content');
  planContainer.innerHTML = '';
  
  (data.agentic_plan || []).forEach((step, index) => {
    const stepEl = document.createElement('div');
    stepEl.className = 'plan-step';
    stepEl.innerHTML = `
      <div class="step-header" onclick="toggleStep(this.parentElement)">
        <span class="step-number">${step.step || index + 1}</span>
        <span class="step-concept">${escapeHtml(step.concept)}</span>
        <span class="step-toggle">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </span>
      </div>
      <div class="step-content">
        <p class="step-explanation">${escapeHtml(step.explanation)}</p>
        <div class="step-diagram">
          <div class="mermaid" id="diagram-${index}">${escapeHtml(step.diagram)}</div>
        </div>
        ${step.animation ? `
          <div class="step-animation">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
            <span>${escapeHtml(step.animation)}</span>
          </div>
        ` : ''}
      </div>
    `;
    planContainer.appendChild(stepEl);
  });
  
  // Render Mermaid diagrams
  setTimeout(() => {
    try {
      mermaid.run({
        querySelector: '.mermaid'
      });
    } catch (e) {
      console.error('Mermaid rendering error:', e);
    }
  }, 100);
}

/**
 * Toggle step expansion
 */
window.toggleStep = function(stepEl) {
  stepEl.classList.toggle('expanded');
};

/**
 * Switch between tabs
 */
function switchTab(tabId) {
  // Update tab buttons
  document.querySelectorAll('.tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.tab === tabId);
  });
  
  // Update tab panes
  document.querySelectorAll('.tab-pane').forEach(pane => {
    pane.classList.add('hidden');
  });
  document.getElementById(`tab-${tabId}`).classList.remove('hidden');
}

/**
 * Download PDF
 */
async function downloadPDF() {
  if (!analysisData) {
    await analyzeVideo();
    if (!analysisData) return;
  }
  
  if (!backendUrl) {
    showError('Please configure the backend URL first.');
    return;
  }
  
  try {
    const response = await fetch(`${backendUrl}/api/generate-pdf`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        video_id: currentVideoId,
        data: analysisData
      })
    });
    
    if (!response.ok) {
      throw new Error('PDF generation failed');
    }
    
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `study-notes-${currentVideoId}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    
    showToast('PDF downloaded!');
  } catch (error) {
    console.error('PDF error:', error);
    // Fallback: generate simple text file
    downloadTextFile();
  }
}

/**
 * Fallback: Download as text file
 */
function downloadTextFile() {
  if (!analysisData) return;
  
  let content = `YOUTUBE STUDY NOTES\n${'='.repeat(50)}\n\n`;
  
  content += `SUMMARY\n${'-'.repeat(30)}\n${analysisData.summary}\n\n`;
  
  content += `STUDY NOTES\n${'-'.repeat(30)}\n`;
  (analysisData.notes || []).forEach(section => {
    content += `\n## ${section.heading}\n`;
    (section.points || []).forEach(point => {
      content += `  • ${point}\n`;
    });
  });
  
  content += `\n\nLEARNING PLAN\n${'-'.repeat(30)}\n`;
  (analysisData.agentic_plan || []).forEach(step => {
    content += `\nStep ${step.step}: ${step.concept}\n`;
    content += `${step.explanation}\n`;
    if (step.animation) {
      content += `Animation suggestion: ${step.animation}\n`;
    }
  });
  
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `study-notes-${currentVideoId}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  
  showToast('Notes downloaded as text file!');
}

/**
 * UI State Management
 */
function showLoading() {
  hide('action-buttons');
  hide('error-state');
  hide('not-youtube');
  hide('results-container');
  show('loading-state');
}

function showResults() {
  hide('loading-state');
  hide('error-state');
  hide('action-buttons');
  show('results-container');
}

function showError(message) {
  hide('loading-state');
  hide('results-container');
  show('action-buttons');
  show('error-state');
  document.getElementById('error-message').textContent = message;
}

function showNotYouTubeState() {
  hide('video-info');
  hide('action-buttons');
  hide('loading-state');
  hide('results-container');
  hide('error-state');
  show('not-youtube');
}

function showActionButtons() {
  hide('not-youtube');
  hide('loading-state');
  hide('error-state');
  show('video-info');
  show('action-buttons');
}

function show(id) {
  document.getElementById(id).classList.remove('hidden');
}

function hide(id) {
  document.getElementById(id).classList.add('hidden');
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text || '';
  return div.innerHTML;
}
