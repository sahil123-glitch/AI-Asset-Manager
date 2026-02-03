/**
 * StudyTube AI - Content Script
 * Injects a side panel on YouTube video pages for AI-powered analysis
 */

(function() {
  'use strict';

  const PANEL_WIDTH = 400;
  let panel = null;
  let currentVideoId = null;
  let analysisResult = null;
  let isAnalyzing = false;

  // Get backend URL from storage - user must configure in popup settings
  async function getBackendUrl() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['backendUrl'], (result) => {
        if (result.backendUrl && result.backendUrl.trim()) {
          resolve(result.backendUrl);
        } else {
          resolve(null);
        }
      });
    });
  }

  // Extract video ID from YouTube URL
  function getVideoId() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('v');
  }

  // Get video title from the page
  function getVideoTitle() {
    const titleElement = document.querySelector('h1.ytd-video-primary-info-renderer yt-formatted-string') ||
                         document.querySelector('h1.title') ||
                         document.querySelector('meta[name="title"]');
    
    if (titleElement) {
      return titleElement.textContent || titleElement.getAttribute('content') || '';
    }
    return document.title.replace(' - YouTube', '');
  }

  // Create the side panel
  function createPanel() {
    if (panel) return panel;

    panel = document.createElement('div');
    panel.id = 'studytube-panel';
    panel.innerHTML = `
      <div class="studytube-header">
        <div class="studytube-logo">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
          </svg>
          <span>StudyTube AI</span>
        </div>
        <button class="studytube-close" id="studytube-close">×</button>
      </div>
      <div class="studytube-content" id="studytube-content">
        <div class="studytube-welcome">
          <div class="studytube-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="12" cy="12" r="10"></circle>
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
          </div>
          <h3>Ready to Analyze</h3>
          <p>Click the button below to generate AI-powered summaries and diagrams for this video.</p>
          <button class="studytube-analyze-btn" id="studytube-analyze">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 2a10 10 0 1 0 10 10"></path>
              <path d="M12 12l4-4"></path>
              <path d="M12 8v4"></path>
            </svg>
            Analyze Video
          </button>
        </div>
      </div>
    `;

    // Add styles
    const styles = document.createElement('style');
    styles.textContent = `
      #studytube-panel {
        position: fixed;
        top: 56px;
        right: 0;
        width: ${PANEL_WIDTH}px;
        height: calc(100vh - 56px);
        background: #0a0a0f;
        border-left: 1px solid rgba(255,255,255,0.06);
        z-index: 9999;
        display: flex;
        flex-direction: column;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        color: #e2e8f0;
        box-shadow: -4px 0 20px rgba(0,0,0,0.3);
      }

      .studytube-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px 20px;
        border-bottom: 1px solid rgba(255,255,255,0.06);
        background: linear-gradient(180deg, rgba(56,189,248,0.05) 0%, transparent 100%);
      }

      .studytube-logo {
        display: flex;
        align-items: center;
        gap: 10px;
        font-weight: 600;
        font-size: 15px;
        color: #fff;
      }

      .studytube-logo svg {
        color: #22d3ee;
      }

      .studytube-close {
        background: none;
        border: none;
        color: #64748b;
        font-size: 24px;
        cursor: pointer;
        padding: 4px 8px;
        border-radius: 6px;
        transition: all 0.2s;
      }

      .studytube-close:hover {
        background: rgba(255,255,255,0.05);
        color: #fff;
      }

      .studytube-content {
        flex: 1;
        overflow-y: auto;
        padding: 20px;
      }

      .studytube-welcome {
        text-align: center;
        padding: 40px 20px;
      }

      .studytube-icon {
        width: 80px;
        height: 80px;
        margin: 0 auto 20px;
        background: linear-gradient(135deg, rgba(34,211,238,0.1), rgba(168,85,247,0.1));
        border-radius: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .studytube-icon svg {
        color: #22d3ee;
      }

      .studytube-welcome h3 {
        font-size: 18px;
        font-weight: 600;
        margin-bottom: 8px;
        color: #fff;
      }

      .studytube-welcome p {
        color: #64748b;
        font-size: 14px;
        line-height: 1.5;
        margin-bottom: 24px;
      }

      .studytube-analyze-btn {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 12px 24px;
        background: linear-gradient(135deg, #06b6d4, #0891b2);
        border: none;
        border-radius: 12px;
        color: #fff;
        font-weight: 600;
        font-size: 14px;
        cursor: pointer;
        transition: all 0.2s;
        box-shadow: 0 4px 15px rgba(6,182,212,0.3);
      }

      .studytube-analyze-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(6,182,212,0.4);
      }

      .studytube-analyze-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        transform: none;
      }

      .studytube-loading {
        text-align: center;
        padding: 60px 20px;
      }

      .studytube-spinner {
        width: 48px;
        height: 48px;
        margin: 0 auto 20px;
        border: 3px solid rgba(34,211,238,0.1);
        border-top-color: #22d3ee;
        border-radius: 50%;
        animation: spin 1s linear infinite;
      }

      @keyframes spin {
        to { transform: rotate(360deg); }
      }

      .studytube-loading h3 {
        font-size: 16px;
        font-weight: 600;
        margin-bottom: 8px;
        color: #fff;
      }

      .studytube-loading p {
        color: #64748b;
        font-size: 13px;
      }

      .studytube-tabs {
        display: flex;
        gap: 4px;
        padding: 12px;
        background: rgba(255,255,255,0.02);
        border-radius: 12px;
        margin-bottom: 20px;
      }

      .studytube-tab {
        flex: 1;
        padding: 10px 12px;
        background: none;
        border: none;
        border-radius: 8px;
        color: #64748b;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }

      .studytube-tab:hover {
        background: rgba(255,255,255,0.03);
        color: #94a3b8;
      }

      .studytube-tab.active {
        background: rgba(34,211,238,0.1);
        color: #22d3ee;
      }

      .studytube-section {
        display: none;
      }

      .studytube-section.active {
        display: block;
      }

      .studytube-category {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        background: rgba(168,85,247,0.1);
        border: 1px solid rgba(168,85,247,0.2);
        border-radius: 8px;
        color: #a855f7;
        font-size: 11px;
        font-weight: 600;
        margin-bottom: 16px;
        text-transform: uppercase;
      }

      .studytube-summary {
        color: #cbd5e1;
        font-size: 14px;
        line-height: 1.7;
        margin-bottom: 24px;
      }

      .studytube-insights {
        margin-top: 20px;
      }

      .studytube-insights-title {
        font-size: 11px;
        font-weight: 600;
        color: #64748b;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: 12px;
      }

      .studytube-insight {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 12px;
        background: rgba(255,255,255,0.02);
        border-radius: 10px;
        margin-bottom: 8px;
      }

      .studytube-insight-num {
        width: 24px;
        height: 24px;
        background: rgba(34,211,238,0.15);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #22d3ee;
        font-size: 11px;
        font-weight: 700;
        flex-shrink: 0;
      }

      .studytube-insight-text {
        color: #94a3b8;
        font-size: 13px;
        line-height: 1.5;
      }

      .studytube-diagram {
        background: rgba(255,255,255,0.02);
        border: 1px solid rgba(255,255,255,0.06);
        border-radius: 12px;
        padding: 16px;
        margin-bottom: 16px;
      }

      .studytube-diagram-header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 12px;
      }

      .studytube-diagram-type {
        padding: 4px 10px;
        background: rgba(168,85,247,0.1);
        border: 1px solid rgba(168,85,247,0.2);
        border-radius: 6px;
        color: #a855f7;
        font-size: 10px;
        font-weight: 600;
        text-transform: uppercase;
      }

      .studytube-diagram-title {
        font-size: 14px;
        font-weight: 600;
        color: #fff;
      }

      .studytube-diagram-desc {
        color: #64748b;
        font-size: 12px;
        margin-bottom: 12px;
      }

      .studytube-diagram-code {
        background: #0f0f15;
        border-radius: 8px;
        padding: 12px;
        font-family: 'Monaco', 'Menlo', monospace;
        font-size: 11px;
        color: rgba(34,211,238,0.8);
        overflow-x: auto;
        white-space: pre-wrap;
      }

      .studytube-note {
        background: rgba(255,255,255,0.02);
        border: 1px solid rgba(255,255,255,0.06);
        border-radius: 12px;
        padding: 16px;
        margin-bottom: 12px;
      }

      .studytube-note-header {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 12px;
      }

      .studytube-note-num {
        width: 24px;
        height: 24px;
        background: rgba(168,85,247,0.15);
        border-radius: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #a855f7;
        font-size: 11px;
        font-weight: 700;
      }

      .studytube-note-title {
        font-size: 14px;
        font-weight: 600;
        color: #fff;
      }

      .studytube-note-points {
        list-style: none;
        padding: 0;
        margin: 0;
      }

      .studytube-note-point {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 8px 0;
        color: #94a3b8;
        font-size: 13px;
        line-height: 1.5;
        border-bottom: 1px solid rgba(255,255,255,0.03);
      }

      .studytube-note-point:last-child {
        border-bottom: none;
      }

      .studytube-note-arrow {
        color: rgba(168,85,247,0.6);
        flex-shrink: 0;
        margin-top: 2px;
      }

      .studytube-download-btn {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 14px 20px;
        background: linear-gradient(135deg, #a855f7, #7c3aed);
        border: none;
        border-radius: 12px;
        color: #fff;
        font-weight: 600;
        font-size: 14px;
        cursor: pointer;
        transition: all 0.2s;
        box-shadow: 0 4px 15px rgba(168,85,247,0.3);
        margin-top: 20px;
      }

      .studytube-download-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(168,85,247,0.4);
      }

      .studytube-error {
        text-align: center;
        padding: 40px 20px;
      }

      .studytube-error-icon {
        width: 64px;
        height: 64px;
        margin: 0 auto 20px;
        background: rgba(239,68,68,0.1);
        border-radius: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .studytube-error-icon svg {
        color: #ef4444;
      }

      .studytube-error h3 {
        font-size: 16px;
        font-weight: 600;
        color: #ef4444;
        margin-bottom: 8px;
      }

      .studytube-error p {
        color: #64748b;
        font-size: 13px;
        margin-bottom: 20px;
      }
    `;

    document.head.appendChild(styles);
    document.body.appendChild(panel);

    // Add event listeners
    document.getElementById('studytube-close').addEventListener('click', hidePanel);
    document.getElementById('studytube-analyze').addEventListener('click', analyzeVideo);

    return panel;
  }

  // Show the panel
  function showPanel() {
    if (!panel) createPanel();
    panel.style.display = 'flex';
    
    // Adjust YouTube player width
    const player = document.querySelector('#player-theater-container, #player-container');
    if (player) {
      player.style.marginRight = `${PANEL_WIDTH}px`;
    }
  }

  // Hide the panel
  function hidePanel() {
    if (panel) {
      panel.style.display = 'none';
    }
    
    // Reset YouTube player width
    const player = document.querySelector('#player-theater-container, #player-container');
    if (player) {
      player.style.marginRight = '0';
    }
  }

  // Analyze the current video
  async function analyzeVideo() {
    const videoId = getVideoId();
    if (!videoId) return;

    isAnalyzing = true;
    const content = document.getElementById('studytube-content');
    
    // Show loading state
    content.innerHTML = `
      <div class="studytube-loading">
        <div class="studytube-spinner"></div>
        <h3>Analyzing Video...</h3>
        <p>Extracting transcript and generating<br>AI-powered study materials.</p>
      </div>
    `;

    try {
      const backendUrl = await getBackendUrl();
      if (!backendUrl) {
        throw new Error('Please configure your backend URL in the extension settings. Click the StudyTube AI icon and go to Settings.');
      }
      
      const response = await fetch(`${backendUrl}/api/analyze-video`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ video_id: videoId })
      });

      if (!response.ok) {
        throw new Error('Analysis failed. Please check your backend URL.');
      }

      analysisResult = await response.json();
      currentVideoId = videoId;
      renderResults();
    } catch (error) {
      content.innerHTML = `
        <div class="studytube-error">
          <div class="studytube-error-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="15" y1="9" x2="9" y2="15"></line>
              <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>
          </div>
          <h3>Analysis Failed</h3>
          <p>${error.message || 'Unable to analyze this video. Please try again.'}</p>
          <button class="studytube-analyze-btn" onclick="location.reload()">
            Try Again
          </button>
        </div>
      `;
    } finally {
      isAnalyzing = false;
    }
  }

  // Render analysis results
  function renderResults() {
    const content = document.getElementById('studytube-content');
    const result = analysisResult;

    content.innerHTML = `
      <div class="studytube-tabs">
        <button class="studytube-tab active" data-tab="summary">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14,2 14,8 20,8"></polyline>
          </svg>
          Summary
        </button>
        <button class="studytube-tab" data-tab="diagrams">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M12 2a10 10 0 0 1 0 20"></path>
            <path d="M2 12h20"></path>
          </svg>
          Diagrams
        </button>
        <button class="studytube-tab" data-tab="notes">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
          </svg>
          Notes
        </button>
      </div>

      <div id="section-summary" class="studytube-section active">
        <div class="studytube-category">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="13,2 3,14 12,14 11,22 21,10 12,10 13,2"></polygon>
          </svg>
          ${result.video_category || 'Educational'}
        </div>
        <div class="studytube-summary">${result.summary}</div>
        
        ${result.key_insights && result.key_insights.length > 0 ? `
          <div class="studytube-insights">
            <div class="studytube-insights-title">Key Insights</div>
            ${result.key_insights.map((insight, i) => `
              <div class="studytube-insight">
                <div class="studytube-insight-num">${i + 1}</div>
                <div class="studytube-insight-text">${insight}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}
        
        <button class="studytube-download-btn" id="studytube-download">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7,10 12,15 17,10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          Download PDF
        </button>
      </div>

      <div id="section-diagrams" class="studytube-section">
        ${result.suggested_diagrams && result.suggested_diagrams.length > 0 ? 
          result.suggested_diagrams.map(diagram => `
            <div class="studytube-diagram">
              <div class="studytube-diagram-header">
                <span class="studytube-diagram-type">${diagram.type.replace('_', ' ')}</span>
                <span class="studytube-diagram-title">${diagram.title}</span>
              </div>
              <div class="studytube-diagram-desc">${diagram.description}</div>
              <div class="studytube-diagram-code">${diagram.mermaid_code}</div>
            </div>
          `).join('') :
          '<p style="color:#64748b;text-align:center;padding:40px;">No diagrams generated for this video.</p>'
        }
      </div>

      <div id="section-notes" class="studytube-section">
        ${result.notes.map((note, i) => `
          <div class="studytube-note">
            <div class="studytube-note-header">
              <div class="studytube-note-num">${i + 1}</div>
              <div class="studytube-note-title">${note.heading}</div>
            </div>
            <ul class="studytube-note-points">
              ${note.points.map(point => `
                <li class="studytube-note-point">
                  <span class="studytube-note-arrow">→</span>
                  ${point}
                </li>
              `).join('')}
            </ul>
          </div>
        `).join('')}
      </div>
    `;

    // Add tab switching
    document.querySelectorAll('.studytube-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.studytube-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.studytube-section').forEach(s => s.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById(`section-${tab.dataset.tab}`).classList.add('active');
      });
    });

    // Add download button handler
    document.getElementById('studytube-download').addEventListener('click', downloadPDF);
  }

  // Download PDF
  async function downloadPDF() {
    if (!analysisResult || !currentVideoId) return;

    const btn = document.getElementById('studytube-download');
    btn.disabled = true;
    btn.innerHTML = `
      <div class="studytube-spinner" style="width:16px;height:16px;margin:0;border-width:2px;"></div>
      Generating PDF...
    `;

    try {
      const backendUrl = await getBackendUrl();
      const response = await fetch(`${backendUrl}/api/generate-pdf`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          video_id: currentVideoId,
          data: analysisResult
        })
      });

      if (!response.ok) throw new Error('PDF generation failed');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `study-notes-${currentVideoId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('PDF download failed:', error);
    } finally {
      btn.disabled = false;
      btn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="7,10 12,15 17,10"></polyline>
          <line x1="12" y1="15" x2="12" y2="3"></line>
        </svg>
        Download PDF
      `;
    }
  }

  // Create floating action button
  function createFAB() {
    const fab = document.createElement('button');
    fab.id = 'studytube-fab';
    fab.innerHTML = `
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
      </svg>
    `;
    
    const fabStyles = document.createElement('style');
    fabStyles.textContent = `
      #studytube-fab {
        position: fixed;
        bottom: 100px;
        right: 20px;
        width: 56px;
        height: 56px;
        background: linear-gradient(135deg, #06b6d4, #a855f7);
        border: none;
        border-radius: 16px;
        color: #fff;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 20px rgba(6,182,212,0.4);
        z-index: 9998;
        transition: all 0.3s;
      }

      #studytube-fab:hover {
        transform: scale(1.1);
        box-shadow: 0 6px 25px rgba(6,182,212,0.5);
      }
    `;

    document.head.appendChild(fabStyles);
    document.body.appendChild(fab);

    fab.addEventListener('click', () => {
      if (panel && panel.style.display !== 'none') {
        hidePanel();
      } else {
        showPanel();
      }
    });
  }

  // Get user settings from storage
  async function getSettings() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['autoShowPanel', 'autoAnalyze'], (result) => {
        resolve({
          autoShowPanel: result.autoShowPanel !== false, // Default true
          autoAnalyze: result.autoAnalyze === true // Default false
        });
      });
    });
  }

  // Initialize on YouTube video pages
  async function init() {
    const videoId = getVideoId();
    if (!videoId) return;

    const settings = await getSettings();

    // Create FAB
    if (!document.getElementById('studytube-fab')) {
      createFAB();
    }

    // Listen for video changes (SPA navigation)
    if (currentVideoId !== videoId) {
      currentVideoId = videoId;
      analysisResult = null;
      
      if (panel) {
        const content = document.getElementById('studytube-content');
        content.innerHTML = `
          <div class="studytube-welcome">
            <div class="studytube-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <circle cx="12" cy="12" r="10"></circle>
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
            </div>
            <h3>Ready to Analyze</h3>
            <p>Click the button below to generate AI-powered summaries and diagrams for this video.</p>
            <button class="studytube-analyze-btn" id="studytube-analyze">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2a10 10 0 1 0 10 10"></path>
                <path d="M12 12l4-4"></path>
                <path d="M12 8v4"></path>
              </svg>
              Analyze Video
            </button>
          </div>
        `;
        document.getElementById('studytube-analyze').addEventListener('click', analyzeVideo);
      }

      // Auto-show panel if enabled
      if (settings.autoShowPanel) {
        showPanel();
        
        // Auto-analyze if enabled
        if (settings.autoAnalyze && !isAnalyzing) {
          setTimeout(() => analyzeVideo(), 500);
        }
      }
    }
  }

  // Listen for messages from popup
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getVideoInfo') {
      sendResponse({
        videoId: getVideoId(),
        videoTitle: getVideoTitle(),
        url: window.location.href,
        isYouTubeVideo: !!getVideoId()
      });
    } else if (request.action === 'openPanel') {
      showPanel();
      sendResponse({ success: true });
    }
    return true;
  });

  // Initialize
  init();

  // Watch for YouTube SPA navigation
  const observer = new MutationObserver(() => {
    init();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

})();
