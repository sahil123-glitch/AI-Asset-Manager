/**
 * StudyTube AI - Content Script
 * Clean NoteGPT-style side panel for YouTube video analysis
 * 
 * ARCHITECTURE: content.js handles UI/DOM only.
 * All backend API calls go through chrome.runtime.sendMessage -> background.js
 */

(function() {
  'use strict';

  console.log('[StudyTube] Content script loaded');

  const PANEL_WIDTH = 320;
  let panel = null;
  let currentVideoId = null;
  let analysisResult = null;
  let transcriptData = null;
  let isAnalyzing = false;
  let currentTab = 'transcript';

  const TABS = [
    { id: 'transcript', icon: 'transcript', label: 'Transcript' },
    { id: 'summary', icon: 'summary', label: 'Summary' },
    { id: 'notes', icon: 'notes', label: 'Notes' },
    { id: 'chat', icon: 'chat', label: 'AI Chat' }
  ];

  const DEFAULT_BACKEND_URL = 'https://ai-asset-manager-patil26.replit.app';

  function getVideoId() {
    const urlParams = new URLSearchParams(window.location.search);
    const videoId = urlParams.get('v');
    console.log('[StudyTube] Video ID detected:', videoId);
    return videoId;
  }

  function getVideoTitle() {
    const titleElement = document.querySelector('h1.ytd-video-primary-info-renderer yt-formatted-string') ||
                         document.querySelector('h1.title') ||
                         document.querySelector('meta[name="title"]');
    if (titleElement) {
      return titleElement.textContent || titleElement.getAttribute('content') || '';
    }
    return document.title.replace(' - YouTube', '');
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  function getIcon(type) {
    const icons = {
      transcript: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>`,
      summary: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
      notes: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
      chat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
      save: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
      download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
      copy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
      share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`,
      expand: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
      close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
      login: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>`,
      send: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
      trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`
    };
    return icons[type] || '';
  }

  function createPanel() {
    if (panel) return panel;

    panel = document.createElement('div');
    panel.id = 'studytube-panel';
    panel.innerHTML = getPanelHTML();

    const styles = document.createElement('style');
    styles.textContent = getPanelStyles();
    document.head.appendChild(styles);
    document.body.appendChild(panel);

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
          <button class="st-icon-btn" id="st-trash-btn" title="Clear">${getIcon('trash')}</button>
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
        <div class="st-empty-state">
          <p>Click "Analyze Video" to get started</p>
          <button class="st-analyze-btn" id="st-analyze-btn">Analyze Video</button>
        </div>
      </div>

      <div class="st-footer">
        <button class="st-save-btn" id="st-save-btn">
          ${getIcon('save')}
          <span>View Note</span>
        </button>
        <div class="st-footer-icons">
          <button class="st-icon-btn st-copy-btn" title="Copy">${getIcon('copy')}</button>
          <button class="st-icon-btn st-share-btn" title="Share">${getIcon('share')}</button>
          <button class="st-icon-btn st-download-btn" title="Download">${getIcon('download')}</button>
        </div>
      </div>
    `;
  }

  function getTranscriptHTML() {
    if (!transcriptData || transcriptData.length === 0) {
      return '<div class="st-empty">No transcript available. Click "Analyze Video" first.</div>';
    }

    return `
      <div class="st-transcript-list">
        ${transcriptData.map((item, index) => `
          <div class="st-transcript-item" data-time="${item.start}">
            <span class="st-time">${formatTime(item.start)}</span>
            <div class="st-text">
              <p>${item.text}</p>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function getSummaryHTML() {
    if (!analysisResult || !analysisResult.summary) {
      return '<div class="st-empty">Analyze video to see summary</div>';
    }

    return `
      <div class="st-summary-content">
        <h3>Summary</h3>
        <p>${analysisResult.summary}</p>
        ${analysisResult.notes && analysisResult.notes.length > 0 ? `
          <div class="st-key-points">
            <h4>Key Features and Capabilities</h4>
            <ul>
              ${analysisResult.notes.slice(0, 3).map(note => `
                <li><strong>${note.heading}</strong></li>
              `).join('')}
            </ul>
          </div>
        ` : ''}
      </div>
    `;
  }

  function getNotesHTML() {
    if (!analysisResult || !analysisResult.notes) {
      return '<div class="st-empty">Analyze video to see notes</div>';
    }

    return `
      <div class="st-notes-content">
        ${analysisResult.notes.map(note => `
          <div class="st-note-section">
            <h4>${note.heading}</h4>
            <ul>
              ${note.points.map(point => `<li>${point}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      </div>
    `;
  }

  function getChatHTML() {
    return `
      <div class="st-chat-content">
        <div class="st-chat-welcome">
          <h3>AI Chat</h3>
          <p class="st-chat-subtitle">Your All-in-One AI Learning Assistant.</p>
          <p>Feel free to ask me anything about this video - for example:</p>
          <ul class="st-chat-suggestions">
            <li>What's this video about?</li>
            <li>Summarize the key points</li>
            <li>Break it down simply</li>
            <li>What's the takeaway here?</li>
            <li>List the core concepts</li>
          </ul>
        </div>
        <div class="st-chat-messages" id="st-chat-messages"></div>
        <div class="st-chat-input-area">
          <textarea id="st-chat-input" placeholder="Feel free to ask me anything about this video." rows="2"></textarea>
          <button class="st-send-btn" id="st-send-btn">${getIcon('send')}</button>
        </div>
      </div>
    `;
  }

  function getLoadingHTML() {
    return `
      <div class="st-loading">
        <div class="st-spinner"></div>
        <p>Analyzing video...</p>
      </div>
    `;
  }

  function getErrorHTML(errorMessage) {
    return `
      <div class="st-error-state">
        <p class="st-error-text">${errorMessage}</p>
        <button class="st-analyze-btn" id="st-analyze-btn">Try Again</button>
      </div>
    `;
  }

  function updateContent() {
    const content = document.getElementById('st-content');
    if (!content) return;

    if (isAnalyzing) {
      content.innerHTML = getLoadingHTML();
      return;
    }

    switch (currentTab) {
      case 'transcript':
        content.innerHTML = getTranscriptHTML();
        break;
      case 'summary':
        content.innerHTML = getSummaryHTML();
        break;
      case 'notes':
        content.innerHTML = getNotesHTML();
        break;
      case 'chat':
        content.innerHTML = getChatHTML();
        setupChatListeners();
        break;
      default:
        content.innerHTML = getTranscriptHTML();
    }
  }

  function setupChatListeners() {
    const sendBtn = document.getElementById('st-send-btn');
    const chatInput = document.getElementById('st-chat-input');

    if (sendBtn && chatInput) {
      sendBtn.addEventListener('click', sendChatMessage);
      chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          sendChatMessage();
        }
      });
    }

    const suggestions = document.querySelectorAll('.st-chat-suggestions li');
    suggestions.forEach(li => {
      li.addEventListener('click', () => {
        const chatInput = document.getElementById('st-chat-input');
        if (chatInput) {
          chatInput.value = li.textContent;
          sendChatMessage();
        }
      });
    });
  }

  async function sendChatMessage() {
    const chatInput = document.getElementById('st-chat-input');
    const messagesDiv = document.getElementById('st-chat-messages');
    
    if (!chatInput || !messagesDiv) return;
    
    const message = chatInput.value.trim();
    if (!message) return;

    console.log('[StudyTube] Sending chat message via background.js');

    messagesDiv.innerHTML += `
      <div class="st-chat-message user">
        <p>${escapeHtml(message)}</p>
      </div>
    `;
    chatInput.value = '';

    const context = analysisResult ? `Summary: ${analysisResult.summary}` : '';

    try {
      const response = await sendMessageToBackground({
        action: 'chatMessage',
        message: message,
        context: context,
        requestType: 'question'
      });

      if (response && response.success) {
        messagesDiv.innerHTML += `
          <div class="st-chat-message assistant">
            <p>${response.data.response}</p>
          </div>
        `;
      } else {
        const errorMsg = response?.error || 'Failed to get response';
        console.error('[StudyTube] Chat error:', errorMsg);
        messagesDiv.innerHTML += `
          <div class="st-chat-message assistant">
            <p style="color: #f87171;">Error: ${escapeHtml(errorMsg)}</p>
          </div>
        `;
      }
    } catch (error) {
      console.error('[StudyTube] Chat error:', error);
      messagesDiv.innerHTML += `
        <div class="st-chat-message assistant">
          <p style="color: #f87171;">Error: Could not reach the server. Please try again.</p>
        </div>
      `;
    }

    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }

  function sendMessageToBackground(message) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(message, (response) => {
        if (chrome.runtime.lastError) {
          console.error('[StudyTube] Runtime error:', chrome.runtime.lastError.message);
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  async function analyzeVideo() {
    const videoId = getVideoId();
    if (!videoId) {
      console.error('[StudyTube] No video ID found');
      return;
    }

    console.log('[StudyTube] Sending analyze request to background.js for video:', videoId);

    isAnalyzing = true;
    updateContent();

    try {
      const response = await sendMessageToBackground({
        action: 'analyzeVideo',
        videoId: videoId
      });

      console.log('[StudyTube] Received response from background.js:', response?.success);

      if (response && response.success) {
        analysisResult = response.data;
        transcriptData = response.data.transcript || [];
        currentVideoId = videoId;
        console.log('[StudyTube] Analysis complete. Transcript items:', transcriptData.length);
      } else {
        const errorMsg = response?.error || 'Analysis failed';
        console.error('[StudyTube] Analysis error:', errorMsg);
        isAnalyzing = false;
        const content = document.getElementById('st-content');
        if (content) {
          content.innerHTML = getErrorHTML(errorMsg);
          const retryBtn = document.getElementById('st-analyze-btn');
          if (retryBtn) {
            retryBtn.addEventListener('click', analyzeVideo);
          }
        }
        return;
      }
    } catch (error) {
      console.error('[StudyTube] Analysis error:', error);
      isAnalyzing = false;
      const content = document.getElementById('st-content');
      if (content) {
        content.innerHTML = getErrorHTML('Could not reach the server. Check your connection and try again.');
        const retryBtn = document.getElementById('st-analyze-btn');
        if (retryBtn) {
          retryBtn.addEventListener('click', analyzeVideo);
        }
      }
      return;
    }

    isAnalyzing = false;
    updateContent();
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function setupEventListeners() {
    document.querySelectorAll('.st-tab-icon').forEach(btn => {
      btn.addEventListener('click', () => {
        const tabId = btn.dataset.tab;
        if (tabId) {
          currentTab = tabId;
          document.querySelectorAll('.st-tab-icon').forEach(t => t.classList.remove('active'));
          btn.classList.add('active');
          document.getElementById('st-tab-label').textContent = TABS.find(t => t.id === tabId)?.label || '';
          updateContent();
        }
      });
    });

    const analyzeBtn = document.getElementById('st-analyze-btn');
    if (analyzeBtn) {
      analyzeBtn.addEventListener('click', analyzeVideo);
    }

    const expandBtn = document.getElementById('st-expand-btn');
    if (expandBtn) {
      expandBtn.addEventListener('click', () => {
        const videoId = getVideoId();
        if (videoId) {
          window.open(`${DEFAULT_BACKEND_URL}/video/${videoId}`, '_blank');
        }
      });
    }

    const loginBtn = document.getElementById('st-login-btn');
    if (loginBtn) {
      loginBtn.addEventListener('click', () => {
        window.open(DEFAULT_BACKEND_URL, '_blank');
      });
    }

    const saveBtn = document.getElementById('st-save-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const videoId = getVideoId();
        if (videoId) {
          window.open(`${DEFAULT_BACKEND_URL}/video/${videoId}`, '_blank');
        }
      });
    }

    const trashBtn = document.getElementById('st-trash-btn');
    if (trashBtn) {
      trashBtn.addEventListener('click', () => {
        analysisResult = null;
        transcriptData = null;
        updateContent();
      });
    }

    const copyBtn = panel.querySelector('.st-copy-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        if (analysisResult) {
          const text = `Summary: ${analysisResult.summary || ''}\n\nNotes:\n${(analysisResult.notes || []).map(n => `${n.heading}\n${n.points.join('\n')}`).join('\n\n')}`;
          navigator.clipboard.writeText(text).then(() => {
            showToast('Copied to clipboard!');
          });
        }
      });
    }

    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('st-transcript-item') || e.target.closest('.st-transcript-item')) {
        const item = e.target.closest('.st-transcript-item');
        if (item) {
          const time = parseFloat(item.dataset.time);
          const video = document.querySelector('video');
          if (video && !isNaN(time)) {
            video.currentTime = time;
          }
        }
      }
    });
  }

  function showToast(message) {
    let toast = document.getElementById('st-toast');
    if (toast) toast.remove();
    toast = document.createElement('div');
    toast.id = 'st-toast';
    toast.textContent = message;
    toast.style.cssText = 'position:fixed;bottom:80px;right:20px;background:#6366f1;color:white;padding:10px 20px;border-radius:8px;z-index:10001;font-size:13px;font-family:-apple-system,sans-serif;';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2000);
  }

  function getPanelStyles() {
    return `
      #studytube-panel {
        position: fixed;
        top: 0;
        right: 0;
        width: ${PANEL_WIDTH}px;
        height: 100vh;
        background: #1a1a2e;
        border-left: 1px solid rgba(255,255,255,0.1);
        z-index: 9999;
        display: flex;
        flex-direction: column;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        color: #e2e8f0;
        font-size: 14px;
      }

      .st-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px;
        border-bottom: 1px solid rgba(255,255,255,0.1);
        background: #16162a;
      }

      .st-logo {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .st-logo-icon {
        width: 28px;
        height: 28px;
        background: linear-gradient(135deg, #6366f1, #8b5cf6);
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .st-logo-icon svg {
        width: 16px;
        height: 16px;
        color: white;
      }

      .st-logo span {
        font-weight: 600;
        font-size: 15px;
        color: white;
      }

      .st-header-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .st-icon-btn {
        width: 32px;
        height: 32px;
        background: transparent;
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
        background: rgba(255,255,255,0.1);
        color: white;
      }

      .st-icon-btn svg {
        width: 16px;
        height: 16px;
      }

      .st-login-btn {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        background: #6366f1;
        border: none;
        border-radius: 6px;
        color: white;
        font-size: 13px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s;
      }

      .st-login-btn:hover {
        background: #5558e3;
      }

      .st-login-btn svg {
        width: 14px;
        height: 14px;
      }

      .st-tabs-row {
        display: flex;
        justify-content: center;
        gap: 4px;
        padding: 12px 16px;
        border-bottom: 1px solid rgba(255,255,255,0.1);
      }

      .st-tab-icon {
        width: 36px;
        height: 36px;
        background: transparent;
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
        background: rgba(255,255,255,0.05);
        color: #94a3b8;
      }

      .st-tab-icon.active {
        background: rgba(99,102,241,0.2);
        color: #818cf8;
      }

      .st-tab-icon svg {
        width: 18px;
        height: 18px;
      }

      .st-current-tab {
        padding: 8px 16px;
        font-size: 13px;
        color: #94a3b8;
        border-bottom: 1px solid rgba(255,255,255,0.06);
      }

      .st-content {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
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
        color: white;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
      }

      .st-analyze-btn:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(99,102,241,0.4);
      }

      .st-empty {
        text-align: center;
        padding: 40px 20px;
        color: #64748b;
      }

      .st-error-state {
        text-align: center;
        padding: 40px 20px;
      }

      .st-error-text {
        color: #f87171;
        margin-bottom: 16px;
        line-height: 1.5;
      }

      .st-loading {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 60px 20px;
      }

      .st-spinner {
        width: 40px;
        height: 40px;
        border: 3px solid rgba(99,102,241,0.2);
        border-top-color: #6366f1;
        border-radius: 50%;
        animation: spin 1s linear infinite;
      }

      @keyframes spin {
        to { transform: rotate(360deg); }
      }

      .st-loading p {
        margin-top: 16px;
        color: #94a3b8;
      }

      .st-transcript-list {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .st-transcript-item {
        display: flex;
        gap: 12px;
        padding: 12px;
        background: rgba(255,255,255,0.02);
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.2s;
      }

      .st-transcript-item:hover {
        background: rgba(255,255,255,0.05);
      }

      .st-time {
        color: #6366f1;
        font-size: 12px;
        font-weight: 500;
        flex-shrink: 0;
      }

      .st-text p {
        color: #e2e8f0;
        line-height: 1.5;
        margin: 0;
      }

      .st-summary-content h3,
      .st-summary-content h4 {
        color: white;
        margin: 0 0 12px 0;
      }

      .st-summary-content h3 {
        font-size: 16px;
      }

      .st-summary-content h4 {
        font-size: 14px;
        margin-top: 20px;
      }

      .st-summary-content p {
        color: #cbd5e1;
        line-height: 1.6;
        margin: 0;
      }

      .st-key-points ul {
        list-style: disc;
        padding-left: 20px;
        color: #94a3b8;
      }

      .st-key-points li {
        margin: 8px 0;
      }

      .st-notes-content {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }

      .st-note-section h4 {
        color: white;
        margin: 0 0 8px 0;
        font-size: 14px;
      }

      .st-note-section ul {
        list-style: disc;
        padding-left: 20px;
        color: #94a3b8;
        margin: 0;
      }

      .st-note-section li {
        margin: 6px 0;
        line-height: 1.5;
      }

      .st-chat-content {
        display: flex;
        flex-direction: column;
        height: 100%;
      }

      .st-chat-welcome h3 {
        color: white;
        margin: 0 0 4px 0;
        font-size: 16px;
      }

      .st-chat-subtitle {
        color: #94a3b8;
        margin: 0 0 16px 0;
        font-size: 13px;
      }

      .st-chat-welcome > p {
        color: #64748b;
        font-size: 13px;
        margin: 0 0 8px 0;
      }

      .st-chat-suggestions {
        list-style: none;
        padding: 0;
        margin: 0;
      }

      .st-chat-suggestions li {
        color: #6366f1;
        padding: 6px 0;
        cursor: pointer;
        font-size: 13px;
      }

      .st-chat-suggestions li:hover {
        color: #818cf8;
      }

      .st-chat-messages {
        flex: 1;
        overflow-y: auto;
        margin: 16px 0;
      }

      .st-chat-message {
        padding: 12px;
        border-radius: 8px;
        margin-bottom: 12px;
      }

      .st-chat-message.user {
        background: rgba(99,102,241,0.2);
        margin-left: 20px;
      }

      .st-chat-message.assistant {
        background: rgba(255,255,255,0.05);
        margin-right: 20px;
      }

      .st-chat-message p {
        margin: 0;
        line-height: 1.5;
      }

      .st-chat-input-area {
        display: flex;
        gap: 8px;
        align-items: flex-end;
        margin-top: auto;
      }

      .st-chat-input-area textarea {
        flex: 1;
        padding: 10px 12px;
        background: rgba(255,255,255,0.05);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 8px;
        color: white;
        font-size: 13px;
        font-family: inherit;
        resize: none;
      }

      .st-chat-input-area textarea::placeholder {
        color: #64748b;
      }

      .st-chat-input-area textarea:focus {
        outline: none;
        border-color: #6366f1;
      }

      .st-send-btn {
        width: 36px;
        height: 36px;
        background: #6366f1;
        border: none;
        border-radius: 8px;
        color: white;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
      }

      .st-send-btn:hover {
        background: #5558e3;
      }

      .st-send-btn svg {
        width: 16px;
        height: 16px;
      }

      .st-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px;
        border-top: 1px solid rgba(255,255,255,0.1);
        background: #16162a;
      }

      .st-save-btn {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 16px;
        background: rgba(255,255,255,0.05);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 6px;
        color: white;
        font-size: 13px;
        cursor: pointer;
        transition: all 0.2s;
      }

      .st-save-btn:hover {
        background: rgba(255,255,255,0.1);
      }

      .st-save-btn svg {
        width: 16px;
        height: 16px;
      }

      .st-footer-icons {
        display: flex;
        gap: 4px;
      }

      @media (max-width: 1400px) {
        #studytube-panel {
          width: 280px;
        }
      }
    `;
  }

  function adjustYouTubeLayout() {
    const ytdApp = document.querySelector('ytd-app');
    if (ytdApp) {
      ytdApp.style.marginRight = `${PANEL_WIDTH}px`;
    }
  }

  function init() {
    if (!getVideoId()) return;

    console.log('[StudyTube] Initializing panel for video:', getVideoId());

    setTimeout(() => {
      createPanel();
      adjustYouTubeLayout();

      chrome.storage.sync.get(['autoAnalyze'], (result) => {
        if (result.autoAnalyze) {
          analyzeVideo();
        }
      });
    }, 1500);
  }

  let lastUrl = location.href;
  new MutationObserver(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      if (getVideoId()) {
        currentVideoId = null;
        analysisResult = null;
        transcriptData = null;
        if (panel) {
          updateContent();
        } else {
          init();
        }
      }
    }
  }).observe(document, { subtree: true, childList: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'openPanel') {
      if (!panel) {
        createPanel();
        adjustYouTubeLayout();
      }
      sendResponse({ success: true });
    } else if (request.action === 'analyze') {
      analyzeVideo();
      sendResponse({ success: true });
    } else if (request.action === 'getVideoInfo') {
      sendResponse({
        isYouTubeVideo: !!getVideoId(),
        videoId: getVideoId(),
        videoTitle: getVideoTitle()
      });
    }
    return true;
  });
})();
