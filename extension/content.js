/**
 * StudyTube AI - Content Script
 * NoteGPT-style side panel for YouTube video analysis
 */

(function() {
  'use strict';

  const PANEL_WIDTH = 320;
  let panel = null;
  let currentVideoId = null;
  let analysisResult = null;
  let transcriptData = null;
  let isAnalyzing = false;
  let isLoggedIn = false;
  let currentTab = 'transcript';

  // Tab definitions matching NoteGPT
  const TABS = [
    { id: 'capture', icon: 'video', label: 'Video Capture' },
    { id: 'transcript', icon: 'transcript', label: 'Transcript' },
    { id: 'summary', icon: 'summary', label: 'Summary' },
    { id: 'chat', icon: 'chat', label: 'AI Chat' },
    { id: 'mindmap', icon: 'mindmap', label: 'AI Mind Map' },
    { id: 'podcast', icon: 'podcast', label: 'AI Podcast' },
    { id: 'presentation', icon: 'presentation', label: 'AI Presentation' }
  ];

  const CATEGORY_TABS = ['All', 'AI', 'Presentations', 'Learning', 'Related'];
  const DEFAULT_BACKEND_URL = 'https://ai-asset-manager-patil26.replit.app';

  // Get backend URL from storage
  async function getBackendUrl() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['backendUrl'], (result) => {
        if (result.backendUrl && result.backendUrl.trim()) {
          resolve(result.backendUrl);
        } else {
          resolve(DEFAULT_BACKEND_URL);
        }
      });
    });
  }

  // Extract video ID from YouTube URL
  function getVideoId() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('v');
  }

  // Get video title
  function getVideoTitle() {
    const titleElement = document.querySelector('h1.ytd-video-primary-info-renderer yt-formatted-string') ||
                         document.querySelector('h1.title') ||
                         document.querySelector('meta[name="title"]');
    if (titleElement) {
      return titleElement.textContent || titleElement.getAttribute('content') || '';
    }
    return document.title.replace(' - YouTube', '');
  }

  // Format timestamp
  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  // Get icon SVG
  function getIcon(type) {
    const icons = {
      video: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="m8 21 4-4 4 4"/><path d="m8 21 4-4 4 4"/></svg>`,
      transcript: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>`,
      summary: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
      chat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
      mindmap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v7"/><path d="M12 15v7"/><path d="m4.93 4.93 4.24 4.24"/><path d="m14.83 14.83 4.24 4.24"/><path d="M2 12h7"/><path d="M15 12h7"/><path d="m4.93 19.07 4.24-4.24"/><path d="m14.83 9.17 4.24-4.24"/></svg>`,
      podcast: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>`,
      presentation: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/></svg>`,
      save: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
      download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
      copy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
      share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`,
      expand: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
      close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
      chevronLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>`,
      chevronRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>`,
      login: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>`,
      premium: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`
    };
    return icons[type] || '';
  }

  // Create the panel
  function createPanel() {
    if (panel) return panel;

    panel = document.createElement('div');
    panel.id = 'studytube-panel';
    panel.innerHTML = getPanelHTML();

    // Add styles
    const styles = document.createElement('style');
    styles.textContent = getPanelStyles();
    document.head.appendChild(styles);
    document.body.appendChild(panel);

    // Add event listeners
    setupEventListeners();

    return panel;
  }

  function getPanelHTML() {
    return `
      <div class="st-header">
        <div class="st-logo">
          <div class="st-logo-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <path d="M8 12l2 2 4-4"/>
            </svg>
          </div>
          <span>StudyTube AI</span>
        </div>
        <div class="st-header-actions">
          <button class="st-icon-btn st-premium-btn" title="Premium">${getIcon('premium')}</button>
          <button class="st-login-btn" id="st-login-btn">
            ${getIcon('login')}
            <span>Log In</span>
          </button>
          <button class="st-icon-btn" id="st-expand-btn" title="Expand">${getIcon('expand')}</button>
        </div>
      </div>

      <div class="st-tabs-row">
        ${TABS.map(tab => `
          <button class="st-tab-icon ${tab.id === currentTab ? 'active' : ''}" data-tab="${tab.id}" title="${tab.label}">
            ${getIcon(tab.icon)}
          </button>
        `).join('')}
      </div>

      <div class="st-current-tab">
        <span id="st-tab-label">${TABS.find(t => t.id === currentTab)?.label || 'Transcript'}</span>
      </div>

      <div class="st-content" id="st-content">
        ${getLoginPromptHTML()}
      </div>

      <div class="st-footer">
        <button class="st-save-btn" id="st-save-btn">
          ${getIcon('save')}
          <span>Save as Note</span>
        </button>
        <div class="st-footer-icons">
          <button class="st-icon-btn" title="Like">${getIcon('premium')}</button>
          <button class="st-icon-btn" title="Copy">${getIcon('copy')}</button>
          <button class="st-icon-btn" title="Share">${getIcon('share')}</button>
          <button class="st-icon-btn" title="Download">${getIcon('download')}</button>
        </div>
      </div>

      <div class="st-category-tabs">
        <button class="st-cat-nav" id="st-cat-prev">${getIcon('chevronLeft')}</button>
        <div class="st-cat-list">
          ${CATEGORY_TABS.map((cat, i) => `
            <button class="st-cat-tab ${i === 0 ? 'active' : ''}">${cat}</button>
          `).join('')}
        </div>
        <button class="st-cat-nav" id="st-cat-next">${getIcon('chevronRight')}</button>
      </div>
    `;
  }

  function getLoginPromptHTML() {
    return `
      <div class="st-login-prompt">
        <div class="st-login-illustration">
          <div class="st-person">
            <div class="st-person-head"></div>
            <div class="st-person-body"></div>
          </div>
          <div class="st-hourglass">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M5 22h14"/>
              <path d="M5 2h14"/>
              <path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/>
              <path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>
            </svg>
          </div>
          <div class="st-documents">
            <div class="st-doc"></div>
            <div class="st-doc"></div>
          </div>
        </div>
        <p class="st-login-text">Log in to get 15 free quotas per month.</p>
        <button class="st-login-action" id="st-login-action">Log In</button>
      </div>
    `;
  }

  function getTranscriptHTML() {
    if (!transcriptData || transcriptData.length === 0) {
      return `
        <div class="st-empty-state">
          <p>No transcript available for this video.</p>
          <button class="st-analyze-btn" id="st-fetch-transcript">Fetch Transcript</button>
        </div>
      `;
    }

    return `
      <div class="st-transcript-list">
        ${transcriptData.map(item => `
          <div class="st-transcript-item" data-time="${item.start}">
            <span class="st-timestamp">${formatTime(item.start)}</span>
            <p class="st-transcript-text">${item.text}</p>
            <button class="st-read-more">Read More ↓</button>
          </div>
        `).join('')}
      </div>
    `;
  }

  function getSummaryHTML() {
    if (!analysisResult) {
      return getLoginPromptHTML();
    }

    return `
      <div class="st-summary-content">
        <div class="st-summary-text">${analysisResult.summary}</div>
        ${analysisResult.key_insights ? `
          <div class="st-insights">
            <h4>Key Insights</h4>
            ${analysisResult.key_insights.map((insight, i) => `
              <div class="st-insight-item">
                <span class="st-insight-num">${i + 1}</span>
                <p>${insight}</p>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }

  function getChatHTML() {
    return `
      <div class="st-chat-container">
        <div class="st-chat-messages" id="st-chat-messages"></div>
        <div class="st-chat-input-area">
          <input type="text" id="st-chat-input" placeholder="Ask about the video..." />
          <button class="st-chat-send" id="st-chat-send">Ask</button>
        </div>
      </div>
    `;
  }

  function getMindMapHTML() {
    if (!analysisResult || !analysisResult.suggested_diagrams) {
      return getLoginPromptHTML();
    }

    const mindmapDiagram = analysisResult.suggested_diagrams.find(d => 
      d.type.toLowerCase().includes('mind') || d.type.toLowerCase().includes('graph')
    );

    if (!mindmapDiagram) {
      return `
        <div class="st-empty-state">
          <p>Generate a mind map from this video content.</p>
          <button class="st-analyze-btn" id="st-generate-mindmap">Generate Mind Map</button>
        </div>
      `;
    }

    return `
      <div class="st-mindmap-container">
        <div class="st-diagram-code">${mindmapDiagram.mermaid_code}</div>
      </div>
    `;
  }

  function setupEventListeners() {
    // Tab switching
    document.querySelectorAll('.st-tab-icon').forEach(tab => {
      tab.addEventListener('click', () => {
        currentTab = tab.dataset.tab;
        document.querySelectorAll('.st-tab-icon').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById('st-tab-label').textContent = 
          TABS.find(t => t.id === currentTab)?.label || '';
        updateContent();
      });
    });

    // Login buttons
    document.getElementById('st-login-btn')?.addEventListener('click', handleLogin);
    document.getElementById('st-login-action')?.addEventListener('click', handleLogin);

    // Save button
    document.getElementById('st-save-btn')?.addEventListener('click', handleSave);

    // Expand button
    document.getElementById('st-expand-btn')?.addEventListener('click', toggleExpand);

    // Category tab navigation
    document.getElementById('st-cat-prev')?.addEventListener('click', () => scrollCategories(-1));
    document.getElementById('st-cat-next')?.addEventListener('click', () => scrollCategories(1));

    // Category tab selection
    document.querySelectorAll('.st-cat-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.st-cat-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
      });
    });
  }

  function getComingSoonHTML(feature) {
    return `
      <div class="st-coming-soon">
        <div class="st-coming-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 6v6l4 2"/>
          </svg>
        </div>
        <h3>${feature}</h3>
        <p>This feature is coming soon. Stay tuned for updates!</p>
      </div>
    `;
  }

  function updateContent() {
    const content = document.getElementById('st-content');
    if (!content) return;

    switch (currentTab) {
      case 'transcript':
        content.innerHTML = isLoggedIn ? getTranscriptHTML() : getLoginPromptHTML();
        if (isLoggedIn) {
          document.getElementById('st-fetch-transcript')?.addEventListener('click', fetchTranscript);
        }
        break;
      case 'summary':
        content.innerHTML = isLoggedIn ? getSummaryHTML() : getLoginPromptHTML();
        break;
      case 'chat':
        content.innerHTML = isLoggedIn ? getChatHTML() : getLoginPromptHTML();
        if (isLoggedIn) setupChat();
        break;
      case 'mindmap':
        content.innerHTML = isLoggedIn ? getMindMapHTML() : getLoginPromptHTML();
        break;
      case 'capture':
        content.innerHTML = getComingSoonHTML('Video Capture');
        break;
      case 'podcast':
        content.innerHTML = getComingSoonHTML('AI Podcast');
        break;
      case 'presentation':
        content.innerHTML = getComingSoonHTML('AI Presentation');
        break;
      default:
        content.innerHTML = getLoginPromptHTML();
    }

    // Re-attach login listeners
    document.getElementById('st-login-action')?.addEventListener('click', handleLogin);
  }

  async function fetchTranscript() {
    const videoId = getVideoId();
    if (!videoId) return;

    const content = document.getElementById('st-content');
    content.innerHTML = `
      <div class="st-loading">
        <div class="st-spinner"></div>
        <p>Fetching transcript...</p>
      </div>
    `;

    try {
      const backendUrl = await getBackendUrl();
      if (!backendUrl) {
        throw new Error('Please configure backend URL in extension settings.');
      }

      const response = await fetch(`${backendUrl}/api/analyze-video`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ video_id: videoId })
      });

      if (!response.ok) throw new Error('Failed to fetch transcript');

      const data = await response.json();
      analysisResult = data;
      
      // Parse transcript from the response if available
      if (data.transcript) {
        transcriptData = data.transcript;
      }
      
      updateContent();
    } catch (error) {
      content.innerHTML = `
        <div class="st-error">
          <p>${error.message}</p>
          <button class="st-retry-btn" onclick="location.reload()">Retry</button>
        </div>
      `;
    }
  }

  function setupChat() {
    const input = document.getElementById('st-chat-input');
    const sendBtn = document.getElementById('st-chat-send');

    sendBtn?.addEventListener('click', () => sendChatMessage());
    input?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') sendChatMessage();
    });
  }

  async function sendChatMessage() {
    const input = document.getElementById('st-chat-input');
    const messages = document.getElementById('st-chat-messages');
    const message = input?.value?.trim();

    if (!message) return;

    // Add user message
    messages.innerHTML += `
      <div class="st-chat-msg user">
        <p>${message}</p>
      </div>
    `;
    input.value = '';

    try {
      const backendUrl = await getBackendUrl();
      if (!backendUrl) throw new Error('Backend not configured');

      const response = await fetch(`${backendUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          video_id: getVideoId(),
          message,
          context: analysisResult?.summary || ''
        })
      });

      const data = await response.json();
      messages.innerHTML += `
        <div class="st-chat-msg assistant">
          <p>${data.response || 'Sorry, I could not process that.'}</p>
        </div>
      `;
      messages.scrollTop = messages.scrollHeight;
    } catch (error) {
      messages.innerHTML += `
        <div class="st-chat-msg error">
          <p>Error: ${error.message}</p>
        </div>
      `;
    }
  }

  function handleLogin() {
    // For now, simulate login - in real implementation would use Firebase
    isLoggedIn = true;
    updateContent();
    
    // Update login button
    const loginBtn = document.getElementById('st-login-btn');
    if (loginBtn) {
      loginBtn.innerHTML = `<span>Account</span>`;
    }
  }

  function handleSave() {
    if (!analysisResult) {
      alert('No content to save. Please analyze a video first.');
      return;
    }
    // Save functionality
    console.log('Saving note:', analysisResult);
  }

  function toggleExpand() {
    const currentWidth = parseInt(panel.style.width) || PANEL_WIDTH;
    const isExpanded = currentWidth > PANEL_WIDTH;
    const newWidth = isExpanded ? PANEL_WIDTH : 500;
    panel.style.width = `${newWidth}px`;
    
    // Adjust YouTube player width
    const player = document.querySelector('#player-theater-container, #player-container');
    if (player) {
      player.style.marginRight = `${newWidth}px`;
    }
  }

  function scrollCategories(direction) {
    const list = document.querySelector('.st-cat-list');
    if (list) {
      list.scrollBy({ left: direction * 100, behavior: 'smooth' });
    }
  }

  function getPanelStyles() {
    return `
      #studytube-panel {
        position: fixed;
        top: 56px;
        right: 0;
        width: ${PANEL_WIDTH}px;
        height: calc(100vh - 56px);
        background: #1a1a2e;
        border-left: 1px solid rgba(255,255,255,0.08);
        z-index: 9999;
        display: flex;
        flex-direction: column;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        color: #e2e8f0;
        box-shadow: -4px 0 20px rgba(0,0,0,0.3);
        transition: width 0.3s ease;
      }

      .st-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px;
        border-bottom: 1px solid rgba(255,255,255,0.08);
        background: #1a1a2e;
      }

      .st-logo {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 600;
        font-size: 14px;
        color: #fff;
      }

      .st-logo-icon {
        width: 24px;
        height: 24px;
        background: linear-gradient(135deg, #6366f1, #8b5cf6);
        border-radius: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .st-logo-icon svg {
        width: 14px;
        height: 14px;
        color: #fff;
      }

      .st-header-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .st-icon-btn {
        width: 32px;
        height: 32px;
        background: none;
        border: none;
        border-radius: 6px;
        color: #94a3b8;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
      }

      .st-icon-btn:hover {
        background: rgba(255,255,255,0.08);
        color: #fff;
      }

      .st-icon-btn svg {
        width: 16px;
        height: 16px;
      }

      .st-premium-btn {
        color: #fbbf24;
      }

      .st-login-btn {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        background: rgba(99, 102, 241, 0.15);
        border: 1px solid rgba(99, 102, 241, 0.3);
        border-radius: 6px;
        color: #a5b4fc;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s;
      }

      .st-login-btn:hover {
        background: rgba(99, 102, 241, 0.25);
      }

      .st-login-btn svg {
        width: 14px;
        height: 14px;
      }

      .st-tabs-row {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        padding: 12px 16px;
        border-bottom: 1px solid rgba(255,255,255,0.08);
        background: rgba(0,0,0,0.2);
      }

      .st-tab-icon {
        width: 36px;
        height: 36px;
        background: none;
        border: none;
        border-radius: 8px;
        color: #64748b;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
      }

      .st-tab-icon:hover {
        background: rgba(255,255,255,0.06);
        color: #94a3b8;
      }

      .st-tab-icon.active {
        background: rgba(99, 102, 241, 0.15);
        color: #a5b4fc;
      }

      .st-tab-icon svg {
        width: 18px;
        height: 18px;
      }

      .st-current-tab {
        padding: 12px 16px;
        background: rgba(99, 102, 241, 0.08);
        border-bottom: 1px solid rgba(255,255,255,0.08);
      }

      .st-current-tab span {
        font-size: 13px;
        font-weight: 500;
        color: #fff;
      }

      .st-content {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
      }

      .st-login-prompt {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 40px 20px;
        text-align: center;
      }

      .st-login-illustration {
        position: relative;
        width: 120px;
        height: 100px;
        margin-bottom: 24px;
      }

      .st-person {
        position: absolute;
        left: 20px;
        bottom: 0;
      }

      .st-person-head {
        width: 20px;
        height: 20px;
        background: #fcd34d;
        border-radius: 50%;
        margin-bottom: 4px;
        margin-left: 6px;
      }

      .st-person-body {
        width: 32px;
        height: 40px;
        background: linear-gradient(135deg, #60a5fa, #3b82f6);
        border-radius: 8px 8px 0 0;
      }

      .st-hourglass {
        position: absolute;
        right: 20px;
        top: 10px;
      }

      .st-hourglass svg {
        width: 40px;
        height: 40px;
        color: #f97316;
      }

      .st-documents {
        position: absolute;
        left: 60px;
        bottom: 10px;
        display: flex;
        gap: 4px;
      }

      .st-doc {
        width: 24px;
        height: 32px;
        background: #e5e7eb;
        border-radius: 4px;
        transform: rotate(-5deg);
      }

      .st-doc:nth-child(2) {
        transform: rotate(5deg);
        background: #d1d5db;
      }

      .st-login-text {
        color: #94a3b8;
        font-size: 14px;
        margin-bottom: 20px;
      }

      .st-login-action {
        padding: 10px 32px;
        background: linear-gradient(135deg, #f97316, #ea580c);
        border: none;
        border-radius: 8px;
        color: #fff;
        font-weight: 600;
        font-size: 14px;
        cursor: pointer;
        transition: all 0.2s;
      }

      .st-login-action:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 15px rgba(249, 115, 22, 0.4);
      }

      .st-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px;
        border-top: 1px solid rgba(255,255,255,0.08);
        background: #1a1a2e;
      }

      .st-save-btn {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 16px;
        background: none;
        border: 1px solid rgba(255,255,255,0.15);
        border-radius: 6px;
        color: #e2e8f0;
        font-size: 13px;
        cursor: pointer;
        transition: all 0.2s;
      }

      .st-save-btn:hover {
        background: rgba(255,255,255,0.05);
        border-color: rgba(255,255,255,0.25);
      }

      .st-save-btn svg {
        width: 14px;
        height: 14px;
      }

      .st-footer-icons {
        display: flex;
        gap: 4px;
      }

      .st-category-tabs {
        display: flex;
        align-items: center;
        padding: 8px 12px;
        border-top: 1px solid rgba(255,255,255,0.08);
        background: #1a1a2e;
      }

      .st-cat-nav {
        width: 28px;
        height: 28px;
        background: none;
        border: none;
        border-radius: 4px;
        color: #64748b;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .st-cat-nav:hover {
        color: #fff;
      }

      .st-cat-nav svg {
        width: 16px;
        height: 16px;
      }

      .st-cat-list {
        display: flex;
        gap: 8px;
        overflow-x: auto;
        scrollbar-width: none;
        padding: 0 8px;
        flex: 1;
      }

      .st-cat-list::-webkit-scrollbar {
        display: none;
      }

      .st-cat-tab {
        padding: 6px 12px;
        background: none;
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 16px;
        color: #94a3b8;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.2s;
      }

      .st-cat-tab:hover {
        border-color: rgba(255,255,255,0.2);
        color: #fff;
      }

      .st-cat-tab.active {
        background: rgba(99, 102, 241, 0.2);
        border-color: rgba(99, 102, 241, 0.4);
        color: #a5b4fc;
      }

      .st-loading {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 60px 20px;
        text-align: center;
      }

      .st-spinner {
        width: 40px;
        height: 40px;
        border: 3px solid rgba(99, 102, 241, 0.2);
        border-top-color: #6366f1;
        border-radius: 50%;
        animation: spin 1s linear infinite;
        margin-bottom: 16px;
      }

      @keyframes spin {
        to { transform: rotate(360deg); }
      }

      .st-loading p {
        color: #94a3b8;
        font-size: 14px;
      }

      .st-transcript-list {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .st-transcript-item {
        padding-bottom: 16px;
        border-bottom: 1px solid rgba(255,255,255,0.06);
      }

      .st-timestamp {
        display: inline-block;
        color: #f97316;
        font-size: 12px;
        font-weight: 600;
        margin-bottom: 8px;
        cursor: pointer;
      }

      .st-timestamp:hover {
        text-decoration: underline;
      }

      .st-transcript-text {
        color: #cbd5e1;
        font-size: 13px;
        line-height: 1.6;
        margin: 0;
      }

      .st-read-more {
        background: none;
        border: none;
        color: #64748b;
        font-size: 12px;
        cursor: pointer;
        margin-top: 8px;
        padding: 0;
      }

      .st-read-more:hover {
        color: #94a3b8;
      }

      .st-empty-state {
        text-align: center;
        padding: 40px 20px;
      }

      .st-empty-state p {
        color: #64748b;
        margin-bottom: 16px;
      }

      .st-analyze-btn {
        padding: 10px 24px;
        background: linear-gradient(135deg, #6366f1, #8b5cf6);
        border: none;
        border-radius: 8px;
        color: #fff;
        font-weight: 600;
        font-size: 14px;
        cursor: pointer;
        transition: all 0.2s;
      }

      .st-analyze-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 15px rgba(99, 102, 241, 0.4);
      }

      .st-chat-container {
        display: flex;
        flex-direction: column;
        height: 100%;
      }

      .st-chat-messages {
        flex: 1;
        overflow-y: auto;
        padding-bottom: 16px;
      }

      .st-chat-msg {
        padding: 12px;
        border-radius: 12px;
        margin-bottom: 12px;
        font-size: 13px;
        line-height: 1.5;
      }

      .st-chat-msg.user {
        background: rgba(99, 102, 241, 0.15);
        margin-left: 20px;
      }

      .st-chat-msg.assistant {
        background: rgba(255,255,255,0.05);
        margin-right: 20px;
      }

      .st-chat-msg.error {
        background: rgba(239, 68, 68, 0.15);
        color: #fca5a5;
      }

      .st-chat-input-area {
        display: flex;
        gap: 8px;
        padding-top: 12px;
        border-top: 1px solid rgba(255,255,255,0.08);
      }

      .st-chat-input-area input {
        flex: 1;
        padding: 10px 14px;
        background: rgba(255,255,255,0.05);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 8px;
        color: #fff;
        font-size: 13px;
      }

      .st-chat-input-area input::placeholder {
        color: #64748b;
      }

      .st-chat-send {
        padding: 10px 16px;
        background: linear-gradient(135deg, #6366f1, #8b5cf6);
        border: none;
        border-radius: 8px;
        color: #fff;
        font-weight: 600;
        font-size: 13px;
        cursor: pointer;
      }

      .st-error {
        text-align: center;
        padding: 40px 20px;
        color: #fca5a5;
      }

      .st-retry-btn {
        margin-top: 16px;
        padding: 8px 20px;
        background: rgba(239, 68, 68, 0.15);
        border: 1px solid rgba(239, 68, 68, 0.3);
        border-radius: 6px;
        color: #fca5a5;
        cursor: pointer;
      }

      .st-summary-content {
        padding: 8px 0;
      }

      .st-summary-text {
        color: #cbd5e1;
        font-size: 14px;
        line-height: 1.7;
        margin-bottom: 20px;
      }

      .st-insights h4 {
        color: #fff;
        font-size: 13px;
        margin-bottom: 12px;
      }

      .st-insight-item {
        display: flex;
        gap: 12px;
        margin-bottom: 12px;
        padding: 12px;
        background: rgba(255,255,255,0.03);
        border-radius: 8px;
      }

      .st-insight-num {
        width: 24px;
        height: 24px;
        background: rgba(99, 102, 241, 0.2);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #a5b4fc;
        font-size: 12px;
        font-weight: 600;
        flex-shrink: 0;
      }

      .st-insight-item p {
        color: #94a3b8;
        font-size: 13px;
        line-height: 1.5;
        margin: 0;
      }

      .st-diagram-code {
        background: #0f0f18;
        padding: 16px;
        border-radius: 8px;
        font-family: 'Monaco', monospace;
        font-size: 11px;
        color: #a5b4fc;
        overflow-x: auto;
        white-space: pre-wrap;
      }

      .st-coming-soon {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 60px 20px;
        text-align: center;
      }

      .st-coming-icon {
        width: 64px;
        height: 64px;
        background: rgba(99, 102, 241, 0.1);
        border-radius: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 20px;
      }

      .st-coming-icon svg {
        width: 32px;
        height: 32px;
        color: #a5b4fc;
      }

      .st-coming-soon h3 {
        color: #fff;
        font-size: 18px;
        font-weight: 600;
        margin-bottom: 8px;
      }

      .st-coming-soon p {
        color: #64748b;
        font-size: 14px;
      }
    `;
  }

  // Show the panel
  function showPanel() {
    if (!panel) createPanel();
    panel.style.display = 'flex';
    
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
    
    const player = document.querySelector('#player-theater-container, #player-container');
    if (player) {
      player.style.marginRight = '0';
    }
  }

  // Initialize
  function init() {
    const videoId = getVideoId();
    if (!videoId) return;

    chrome.storage.sync.get(['autoShowPanel', 'autoAnalyze'], (result) => {
      if (result.autoShowPanel !== false) {
        showPanel();
      }
    });
  }

  // Watch for URL changes
  let lastUrl = location.href;
  new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
      lastUrl = url;
      if (getVideoId()) {
        currentVideoId = getVideoId();
        if (panel) {
          updateContent();
        }
        init();
      } else {
        hidePanel();
      }
    }
  }).observe(document, { subtree: true, childList: true });

  // Listen for messages from popup
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'togglePanel') {
      if (panel && panel.style.display !== 'none') {
        hidePanel();
      } else {
        showPanel();
      }
      sendResponse({ success: true });
    }
    return true;
  });

  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
