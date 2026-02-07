/**
 * StudyTube AI - Content Script
 * NoteGPT-style side panel for YouTube video analysis
 * 
 * ARCHITECTURE: content.js handles UI/DOM only.
 * All backend API calls go through chrome.runtime.sendMessage -> background.js
 */

(function() {
  'use strict';

  console.log('[StudyTube] Content script loaded');

  const PANEL_WIDTH = 400;
  let panel = null;
  let currentVideoId = null;
  let analysisResult = null;
  let transcriptData = null;
  let isAnalyzing = false;
  let currentTab = 'summary';
  let chatMessages = [];

  const analysisCache = {};

  const TABS = [
    { id: 'summary', label: 'Summary' },
    { id: 'transcript', label: 'Transcript' },
    { id: 'notes', label: 'Notes' },
    { id: 'chat', label: 'AI Chat' },
    { id: 'mindmap', label: 'Mind Map' }
  ];

  const DEFAULT_BACKEND_URL = 'https://ai-asset-manager-patil26.replit.app';

  function getVideoId() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('v');
  }

  function getVideoTitle() {
    const el = document.querySelector('#above-the-fold #title h1 yt-formatted-string') ||
               document.querySelector('h1.ytd-video-primary-info-renderer yt-formatted-string') ||
               document.querySelector('h1.title') ||
               document.querySelector('meta[name="title"]');
    if (el) return el.textContent || el.getAttribute('content') || '';
    return document.title.replace(' - YouTube', '');
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  function getIcon(type) {
    const icons = {
      save: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
      download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
      copy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
      expand: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
      close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
      send: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
      trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
      mindmap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><circle cx="4" cy="6" r="2"/><circle cx="20" cy="6" r="2"/><circle cx="4" cy="18" r="2"/><circle cx="20" cy="18" r="2"/><line x1="9.5" y1="10.5" x2="5.5" y2="7.5"/><line x1="14.5" y1="10.5" x2="18.5" y2="7.5"/><line x1="9.5" y1="13.5" x2="5.5" y2="16.5"/><line x1="14.5" y1="13.5" x2="18.5" y2="16.5"/></svg>`
    };
    return icons[type] || '';
  }

  function createPanel() {
    if (panel) return panel;

    panel = document.createElement('div');
    panel.id = 'studytube-panel';
    panel.innerHTML = getPanelHTML();

    const styles = document.createElement('style');
    styles.id = 'studytube-styles';
    styles.textContent = getPanelStyles();
    document.head.appendChild(styles);
    document.body.appendChild(panel);

    setupEventListeners();
    return panel;
  }

  function getPanelHTML() {
    const videoId = getVideoId();
    const videoTitle = getVideoTitle();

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
          <button class="st-icon-btn" id="st-trash-btn" title="Clear analysis">${getIcon('trash')}</button>
          <button class="st-icon-btn" id="st-expand-btn" title="Open in StudyTube">${getIcon('expand')}</button>
          <button class="st-icon-btn" id="st-close-btn" title="Close panel">${getIcon('close')}</button>
        </div>
      </div>

      <div class="st-video-info" id="st-video-info">
        <div class="st-video-badge">
          <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
            <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0C.488 3.45.029 5.804 0 12c.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0C23.512 20.55 23.971 18.196 24 12c-.029-6.185-.484-8.549-4.385-8.816zM9 16V8l8 4-8 4z"/>
          </svg>
          <span class="st-video-title" id="st-video-title">${escapeHtml(videoTitle || 'YouTube Video')}</span>
        </div>
      </div>

      <div class="st-tabs-bar">
        ${TABS.map(tab => `
          <button class="st-tab ${tab.id === currentTab ? 'active' : ''}" data-tab="${tab.id}">
            ${tab.label}
          </button>
        `).join('')}
      </div>

      <div class="st-content" id="st-content">
        <div class="st-empty-state">
          <div class="st-empty-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="48" height="48">
              <path d="M13 10V3L4 14h7v7l9-11h-7z"/>
            </svg>
          </div>
          <h3>Ready to Analyze</h3>
          <p>Get AI-powered summary, notes, and transcript for this video</p>
          <button class="st-analyze-btn" id="st-analyze-btn">Analyze Video</button>
        </div>
      </div>

      <div class="st-footer">
        <button class="st-footer-btn st-save-btn" id="st-save-btn">
          ${getIcon('save')}
          <span>Open in StudyTube</span>
        </button>
        <div class="st-footer-icons">
          <button class="st-icon-btn st-copy-btn" title="Copy to clipboard">${getIcon('copy')}</button>
          <button class="st-icon-btn st-download-btn" title="Download">${getIcon('download')}</button>
        </div>
      </div>
    `;
  }

  function getTranscriptHTML() {
    if (!transcriptData || transcriptData.length === 0) {
      return '<div class="st-placeholder"><p>Analyze the video to view its transcript with clickable timestamps.</p></div>';
    }

    return `
      <div class="st-transcript-list">
        ${transcriptData.map(item => `
          <div class="st-transcript-item" data-time="${item.start}">
            <span class="st-time">${formatTime(item.start)}</span>
            <span class="st-text">${escapeHtml(item.text)}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  function getSummaryHTML() {
    if (!analysisResult || !analysisResult.summary) {
      return '<div class="st-placeholder"><p>Analyze the video to generate an AI-powered summary.</p></div>';
    }

    return `
      <div class="st-summary-content">
        <div class="st-section">
          <h3>Summary</h3>
          <p>${analysisResult.summary}</p>
        </div>
        ${analysisResult.notes && analysisResult.notes.length > 0 ? `
          <div class="st-section">
            <h4>Key Points</h4>
            <ul>
              ${analysisResult.notes.slice(0, 5).map(note => `
                <li><strong>${escapeHtml(note.heading)}</strong></li>
              `).join('')}
            </ul>
          </div>
        ` : ''}
        ${analysisResult.learning_plan ? `
          <div class="st-section">
            <h4>Learning Plan</h4>
            <p>${analysisResult.learning_plan}</p>
          </div>
        ` : ''}
      </div>
    `;
  }

  function getNotesHTML() {
    if (!analysisResult || !analysisResult.notes) {
      return '<div class="st-placeholder"><p>Analyze the video to generate structured study notes.</p></div>';
    }

    return `
      <div class="st-notes-content">
        ${analysisResult.notes.map(note => `
          <div class="st-note-card">
            <h4>${escapeHtml(note.heading)}</h4>
            <ul>
              ${note.points.map(point => `<li>${escapeHtml(point)}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      </div>
    `;
  }

  function getChatHTML() {
    return `
      <div class="st-chat-content">
        <div class="st-chat-messages" id="st-chat-messages">
          ${chatMessages.length === 0 ? `
            <div class="st-chat-welcome">
              <h3>AI Chat</h3>
              <p class="st-chat-subtitle">Ask anything about this video</p>
              <div class="st-chat-suggestions" id="st-chat-suggestions">
                <button class="st-suggestion-chip">What is this video about?</button>
                <button class="st-suggestion-chip">Summarize the key points</button>
                <button class="st-suggestion-chip">Explain it simply</button>
                <button class="st-suggestion-chip">What are the main takeaways?</button>
                <button class="st-suggestion-chip">List the core concepts</button>
              </div>
            </div>
          ` : chatMessages.map(msg => `
            <div class="st-chat-message ${msg.role}">
              <p>${msg.role === 'user' ? escapeHtml(msg.text) : msg.text}</p>
            </div>
          `).join('')}
        </div>
        <div class="st-chat-input-area">
          <textarea id="st-chat-input" placeholder="Ask about this video..." rows="1"></textarea>
          <button class="st-send-btn" id="st-send-btn">${getIcon('send')}</button>
        </div>
      </div>
    `;
  }

  function getMindMapHTML() {
    const videoId = getVideoId();
    return `
      <div class="st-mindmap-content">
        <div class="st-mindmap-preview">
          ${getIcon('mindmap')}
          <h3>Mind Map</h3>
          <p>View an interactive mind map of this video's key concepts on the StudyTube website.</p>
          <button class="st-mindmap-btn" id="st-mindmap-open-btn">Open Mind Map</button>
        </div>
      </div>
    `;
  }

  function getLoadingHTML() {
    return `
      <div class="st-loading">
        <div class="st-spinner"></div>
        <p>Analyzing video with AI...</p>
        <span class="st-loading-sub">This may take a moment</span>
      </div>
    `;
  }

  function getErrorHTML(errorMessage) {
    return `
      <div class="st-error-state">
        <p class="st-error-text">${escapeHtml(errorMessage)}</p>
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

    if (currentTab === 'mindmap') {
      content.innerHTML = getMindMapHTML();
      const openBtn = document.getElementById('st-mindmap-open-btn');
      if (openBtn) {
        openBtn.addEventListener('click', () => {
          const videoId = getVideoId();
          if (videoId) {
            window.open(`${DEFAULT_BACKEND_URL}/video/${videoId}`, '_blank');
          }
        });
      }
      return;
    }

    if (!analysisResult && currentTab !== 'chat') {
      content.innerHTML = `
        <div class="st-empty-state">
          <div class="st-empty-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="48" height="48">
              <path d="M13 10V3L4 14h7v7l9-11h-7z"/>
            </svg>
          </div>
          <h3>Ready to Analyze</h3>
          <p>Get AI-powered summary, notes, and transcript for this video</p>
          <button class="st-analyze-btn" id="st-analyze-btn">Analyze Video</button>
        </div>
      `;
      const btn = document.getElementById('st-analyze-btn');
      if (btn) btn.addEventListener('click', analyzeVideo);
      return;
    }

    switch (currentTab) {
      case 'summary':
        content.innerHTML = getSummaryHTML();
        break;
      case 'transcript':
        content.innerHTML = getTranscriptHTML();
        break;
      case 'notes':
        content.innerHTML = getNotesHTML();
        break;
      case 'chat':
        content.innerHTML = getChatHTML();
        setupChatListeners();
        break;
      default:
        content.innerHTML = getSummaryHTML();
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
      chatInput.addEventListener('input', () => {
        chatInput.style.height = 'auto';
        chatInput.style.height = Math.min(chatInput.scrollHeight, 80) + 'px';
      });
    }

    const suggestions = document.querySelectorAll('.st-suggestion-chip');
    suggestions.forEach(chip => {
      chip.addEventListener('click', () => {
        const chatInput = document.getElementById('st-chat-input');
        if (chatInput) {
          chatInput.value = chip.textContent;
          sendChatMessage();
        }
      });
    });

    const messagesDiv = document.getElementById('st-chat-messages');
    if (messagesDiv) messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }

  async function sendChatMessage() {
    const chatInput = document.getElementById('st-chat-input');
    const messagesDiv = document.getElementById('st-chat-messages');
    
    if (!chatInput || !messagesDiv) return;
    
    const message = chatInput.value.trim();
    if (!message) return;

    console.log('[StudyTube] Sending chat message via background.js');

    chatMessages.push({ role: 'user', text: message });

    const welcomeDiv = messagesDiv.querySelector('.st-chat-welcome');
    if (welcomeDiv) welcomeDiv.remove();

    messagesDiv.innerHTML += `
      <div class="st-chat-message user">
        <p>${escapeHtml(message)}</p>
      </div>
      <div class="st-chat-message assistant st-typing" id="st-typing-indicator">
        <div class="st-typing-dots"><span></span><span></span><span></span></div>
      </div>
    `;
    chatInput.value = '';
    chatInput.style.height = 'auto';
    messagesDiv.scrollTop = messagesDiv.scrollHeight;

    const context = analysisResult ? `Video Title: ${getVideoTitle()}\nSummary: ${analysisResult.summary}` : `Video Title: ${getVideoTitle()}`;

    try {
      const response = await sendMessageToBackground({
        action: 'chatMessage',
        message: message,
        context: context,
        requestType: 'question'
      });

      const typingEl = document.getElementById('st-typing-indicator');
      if (typingEl) typingEl.remove();

      if (response && response.success) {
        const responseText = response.data.response;
        chatMessages.push({ role: 'assistant', text: responseText });
        messagesDiv.innerHTML += `
          <div class="st-chat-message assistant">
            <p>${responseText}</p>
          </div>
        `;
      } else {
        const errorMsg = response?.error || 'Failed to get response';
        console.error('[StudyTube] Chat error:', errorMsg);
        messagesDiv.innerHTML += `
          <div class="st-chat-message assistant st-error">
            <p>Error: ${escapeHtml(errorMsg)}</p>
          </div>
        `;
      }
    } catch (error) {
      console.error('[StudyTube] Chat error:', error);
      const typingEl = document.getElementById('st-typing-indicator');
      if (typingEl) typingEl.remove();
      messagesDiv.innerHTML += `
        <div class="st-chat-message assistant st-error">
          <p>Could not reach the server. Please try again.</p>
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

    if (analysisCache[videoId]) {
      console.log('[StudyTube] Loading cached analysis for:', videoId);
      analysisResult = analysisCache[videoId].analysis;
      transcriptData = analysisCache[videoId].transcript;
      currentVideoId = videoId;
      currentTab = 'summary';
      updateTabUI();
      updateContent();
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

        analysisCache[videoId] = {
          analysis: analysisResult,
          transcript: transcriptData
        };

        currentTab = 'summary';
        updateTabUI();
        console.log('[StudyTube] Analysis complete. Transcript items:', transcriptData.length);
      } else {
        const errorMsg = response?.error || 'Analysis failed';
        console.error('[StudyTube] Analysis error:', errorMsg);
        isAnalyzing = false;
        const content = document.getElementById('st-content');
        if (content) {
          content.innerHTML = getErrorHTML(errorMsg);
          const retryBtn = document.getElementById('st-analyze-btn');
          if (retryBtn) retryBtn.addEventListener('click', analyzeVideo);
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
        if (retryBtn) retryBtn.addEventListener('click', analyzeVideo);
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

  function updateTabUI() {
    document.querySelectorAll('.st-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.tab === currentTab);
    });
  }

  function setupEventListeners() {
    document.querySelectorAll('.st-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        const tabId = btn.dataset.tab;
        if (tabId) {
          currentTab = tabId;
          updateTabUI();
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

    const closeBtn = document.getElementById('st-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        if (panel) {
          panel.style.display = 'none';
          const ytdApp = document.querySelector('ytd-app');
          if (ytdApp) ytdApp.style.marginRight = '0px';
        }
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
        const videoId = getVideoId();
        if (videoId) delete analysisCache[videoId];
        analysisResult = null;
        transcriptData = null;
        chatMessages = [];
        currentTab = 'summary';
        updateTabUI();
        updateContent();
      });
    }

    const copyBtn = panel.querySelector('.st-copy-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        if (analysisResult) {
          const text = `Summary:\n${analysisResult.summary || ''}\n\nNotes:\n${(analysisResult.notes || []).map(n => `${n.heading}\n${n.points.join('\n')}`).join('\n\n')}`;
          navigator.clipboard.writeText(text).then(() => {
            showToast('Copied to clipboard!');
          });
        } else {
          showToast('Analyze video first');
        }
      });
    }

    document.addEventListener('click', (e) => {
      const item = e.target.closest('.st-transcript-item');
      if (item) {
        const time = parseFloat(item.dataset.time);
        const video = document.querySelector('video');
        if (video && !isNaN(time)) {
          video.currentTime = time;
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
    toast.style.cssText = `position:fixed;bottom:80px;right:${PANEL_WIDTH/2 - 60}px;background:#6366f1;color:white;padding:10px 20px;border-radius:8px;z-index:10001;font-size:13px;font-family:-apple-system,sans-serif;box-shadow:0 4px 12px rgba(0,0,0,0.3);`;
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
        background: #0f0f1a;
        border-left: 1px solid rgba(255,255,255,0.08);
        z-index: 9999;
        display: flex;
        flex-direction: column;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        color: #e2e8f0;
        font-size: 14px;
        box-shadow: -2px 0 20px rgba(0,0,0,0.3);
      }

      .st-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 14px;
        border-bottom: 1px solid rgba(255,255,255,0.08);
        background: #0a0a18;
        flex-shrink: 0;
      }

      .st-logo {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .st-logo-icon {
        width: 26px;
        height: 26px;
        background: linear-gradient(135deg, #6366f1, #8b5cf6);
        border-radius: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .st-logo-icon svg {
        width: 14px;
        height: 14px;
        color: white;
      }

      .st-logo span {
        font-weight: 600;
        font-size: 14px;
        color: white;
        white-space: nowrap;
      }

      .st-header-actions {
        display: flex;
        align-items: center;
        gap: 2px;
      }

      .st-icon-btn {
        width: 30px;
        height: 30px;
        background: transparent;
        border: none;
        border-radius: 6px;
        color: #64748b;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s;
        flex-shrink: 0;
      }

      .st-icon-btn:hover {
        background: rgba(255,255,255,0.08);
        color: #94a3b8;
      }

      .st-icon-btn svg {
        width: 15px;
        height: 15px;
      }

      .st-video-info {
        padding: 8px 14px;
        border-bottom: 1px solid rgba(255,255,255,0.06);
        background: rgba(255,255,255,0.02);
        flex-shrink: 0;
      }

      .st-video-badge {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .st-video-badge svg {
        width: 14px;
        height: 14px;
        color: #ef4444;
        flex-shrink: 0;
      }

      .st-video-title {
        font-size: 12px;
        color: #94a3b8;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .st-tabs-bar {
        display: flex;
        padding: 0;
        border-bottom: 1px solid rgba(255,255,255,0.08);
        background: #0a0a18;
        overflow-x: auto;
        flex-shrink: 0;
      }

      .st-tabs-bar::-webkit-scrollbar {
        display: none;
      }

      .st-tab {
        flex: 1;
        padding: 10px 4px;
        background: transparent;
        border: none;
        border-bottom: 2px solid transparent;
        color: #64748b;
        cursor: pointer;
        font-size: 12px;
        font-weight: 500;
        font-family: inherit;
        transition: all 0.15s;
        white-space: nowrap;
        text-align: center;
      }

      .st-tab:hover {
        color: #94a3b8;
        background: rgba(255,255,255,0.03);
      }

      .st-tab.active {
        color: #818cf8;
        border-bottom-color: #6366f1;
      }

      .st-content {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
      }

      .st-content::-webkit-scrollbar {
        width: 4px;
      }

      .st-content::-webkit-scrollbar-track {
        background: transparent;
      }

      .st-content::-webkit-scrollbar-thumb {
        background: rgba(255,255,255,0.1);
        border-radius: 4px;
      }

      .st-empty-state {
        text-align: center;
        padding: 40px 20px;
      }

      .st-empty-icon {
        margin-bottom: 16px;
        color: #6366f1;
      }

      .st-empty-icon svg {
        opacity: 0.6;
      }

      .st-empty-state h3 {
        color: #e2e8f0;
        font-size: 16px;
        margin: 0 0 8px 0;
      }

      .st-empty-state p {
        color: #64748b;
        margin: 0 0 20px 0;
        font-size: 13px;
        line-height: 1.5;
      }

      .st-analyze-btn {
        padding: 10px 28px;
        background: linear-gradient(135deg, #6366f1, #8b5cf6);
        border: none;
        border-radius: 8px;
        color: white;
        font-weight: 600;
        font-size: 14px;
        cursor: pointer;
        transition: all 0.2s;
        font-family: inherit;
      }

      .st-analyze-btn:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 16px rgba(99,102,241,0.4);
      }

      .st-analyze-btn:active {
        transform: translateY(0);
      }

      .st-placeholder {
        text-align: center;
        padding: 40px 20px;
        color: #64748b;
        line-height: 1.6;
      }

      .st-error-state {
        text-align: center;
        padding: 40px 20px;
      }

      .st-error-text {
        color: #f87171;
        margin-bottom: 16px;
        line-height: 1.5;
        font-size: 13px;
      }

      .st-loading {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 60px 20px;
      }

      .st-spinner {
        width: 36px;
        height: 36px;
        border: 3px solid rgba(99,102,241,0.15);
        border-top-color: #6366f1;
        border-radius: 50%;
        animation: st-spin 0.8s linear infinite;
      }

      @keyframes st-spin {
        to { transform: rotate(360deg); }
      }

      .st-loading p {
        margin: 16px 0 4px 0;
        color: #e2e8f0;
        font-size: 14px;
      }

      .st-loading-sub {
        color: #64748b;
        font-size: 12px;
      }

      .st-section {
        margin-bottom: 20px;
      }

      .st-section h3 {
        color: #e2e8f0;
        font-size: 15px;
        margin: 0 0 10px 0;
        font-weight: 600;
      }

      .st-section h4 {
        color: #cbd5e1;
        font-size: 13px;
        margin: 0 0 8px 0;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .st-section p,
      .st-summary-content p {
        color: #94a3b8;
        line-height: 1.7;
        margin: 0;
        font-size: 13px;
      }

      .st-section ul {
        list-style: none;
        padding: 0;
        margin: 0;
      }

      .st-section ul li {
        color: #94a3b8;
        padding: 6px 0 6px 16px;
        position: relative;
        font-size: 13px;
        line-height: 1.5;
      }

      .st-section ul li::before {
        content: '';
        position: absolute;
        left: 0;
        top: 13px;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #6366f1;
      }

      .st-section ul li strong {
        color: #e2e8f0;
      }

      .st-transcript-list {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .st-transcript-item {
        display: flex;
        gap: 12px;
        padding: 8px 10px;
        border-radius: 6px;
        cursor: pointer;
        transition: background 0.15s;
        align-items: flex-start;
      }

      .st-transcript-item:hover {
        background: rgba(255,255,255,0.04);
      }

      .st-time {
        color: #6366f1;
        font-size: 11px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        flex-shrink: 0;
        padding-top: 2px;
      }

      .st-text {
        color: #b0b8c8;
        line-height: 1.5;
        font-size: 13px;
      }

      .st-notes-content {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .st-note-card {
        background: rgba(255,255,255,0.03);
        border: 1px solid rgba(255,255,255,0.06);
        border-radius: 8px;
        padding: 14px;
      }

      .st-note-card h4 {
        color: #e2e8f0;
        margin: 0 0 10px 0;
        font-size: 13px;
        font-weight: 600;
      }

      .st-note-card ul {
        list-style: none;
        padding: 0;
        margin: 0;
      }

      .st-note-card li {
        color: #94a3b8;
        padding: 4px 0 4px 16px;
        position: relative;
        font-size: 13px;
        line-height: 1.5;
      }

      .st-note-card li::before {
        content: '';
        position: absolute;
        left: 0;
        top: 11px;
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: #818cf8;
      }

      .st-chat-content {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 0;
      }

      .st-chat-welcome {
        padding: 12px 0;
      }

      .st-chat-welcome h3 {
        color: #e2e8f0;
        margin: 0 0 4px 0;
        font-size: 16px;
      }

      .st-chat-subtitle {
        color: #64748b;
        margin: 0 0 16px 0;
        font-size: 13px;
      }

      .st-chat-suggestions {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .st-suggestion-chip {
        display: block;
        width: 100%;
        text-align: left;
        padding: 10px 12px;
        background: rgba(99,102,241,0.08);
        border: 1px solid rgba(99,102,241,0.15);
        border-radius: 8px;
        color: #818cf8;
        font-size: 13px;
        cursor: pointer;
        transition: all 0.15s;
        font-family: inherit;
      }

      .st-suggestion-chip:hover {
        background: rgba(99,102,241,0.15);
        border-color: rgba(99,102,241,0.3);
      }

      .st-chat-messages {
        flex: 1;
        overflow-y: auto;
        min-height: 0;
      }

      .st-chat-messages::-webkit-scrollbar {
        width: 4px;
      }

      .st-chat-messages::-webkit-scrollbar-thumb {
        background: rgba(255,255,255,0.1);
        border-radius: 4px;
      }

      .st-chat-message {
        padding: 10px 12px;
        border-radius: 8px;
        margin-bottom: 8px;
        font-size: 13px;
      }

      .st-chat-message.user {
        background: rgba(99,102,241,0.15);
        margin-left: 24px;
      }

      .st-chat-message.assistant {
        background: rgba(255,255,255,0.04);
        margin-right: 24px;
      }

      .st-chat-message.st-error {
        background: rgba(248,113,113,0.1);
        border: 1px solid rgba(248,113,113,0.2);
      }

      .st-chat-message.st-error p {
        color: #f87171;
      }

      .st-chat-message p {
        margin: 0;
        line-height: 1.6;
        color: #cbd5e1;
      }

      .st-chat-message.user p {
        color: #e2e8f0;
      }

      .st-typing-dots {
        display: flex;
        gap: 4px;
        padding: 4px 0;
      }

      .st-typing-dots span {
        width: 6px;
        height: 6px;
        background: #64748b;
        border-radius: 50%;
        animation: st-bounce 1.2s infinite;
      }

      .st-typing-dots span:nth-child(2) { animation-delay: 0.15s; }
      .st-typing-dots span:nth-child(3) { animation-delay: 0.3s; }

      @keyframes st-bounce {
        0%, 60%, 100% { transform: translateY(0); }
        30% { transform: translateY(-6px); }
      }

      .st-chat-input-area {
        display: flex;
        gap: 8px;
        align-items: flex-end;
        padding-top: 12px;
        border-top: 1px solid rgba(255,255,255,0.06);
        margin-top: auto;
        flex-shrink: 0;
      }

      .st-chat-input-area textarea {
        flex: 1;
        padding: 8px 12px;
        background: rgba(255,255,255,0.05);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 8px;
        color: white;
        font-size: 13px;
        font-family: inherit;
        resize: none;
        line-height: 1.4;
        max-height: 80px;
      }

      .st-chat-input-area textarea::placeholder {
        color: #4b5563;
      }

      .st-chat-input-area textarea:focus {
        outline: none;
        border-color: #6366f1;
        background: rgba(255,255,255,0.07);
      }

      .st-send-btn {
        width: 34px;
        height: 34px;
        background: #6366f1;
        border: none;
        border-radius: 8px;
        color: white;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s;
        flex-shrink: 0;
      }

      .st-send-btn:hover {
        background: #5558e3;
      }

      .st-send-btn svg {
        width: 14px;
        height: 14px;
      }

      .st-mindmap-content {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 100%;
      }

      .st-mindmap-preview {
        text-align: center;
        padding: 20px;
      }

      .st-mindmap-preview svg {
        width: 56px;
        height: 56px;
        color: #6366f1;
        opacity: 0.7;
        margin-bottom: 16px;
      }

      .st-mindmap-preview h3 {
        color: #e2e8f0;
        font-size: 16px;
        margin: 0 0 8px 0;
      }

      .st-mindmap-preview p {
        color: #64748b;
        font-size: 13px;
        line-height: 1.6;
        margin: 0 0 20px 0;
      }

      .st-mindmap-btn {
        padding: 10px 28px;
        background: linear-gradient(135deg, #6366f1, #8b5cf6);
        border: none;
        border-radius: 8px;
        color: white;
        font-weight: 600;
        font-size: 14px;
        cursor: pointer;
        transition: all 0.2s;
        font-family: inherit;
      }

      .st-mindmap-btn:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 16px rgba(99,102,241,0.4);
      }

      .st-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 14px;
        border-top: 1px solid rgba(255,255,255,0.08);
        background: #0a0a18;
        flex-shrink: 0;
      }

      .st-footer-btn {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 7px 14px;
        background: rgba(255,255,255,0.05);
        border: 1px solid rgba(255,255,255,0.08);
        border-radius: 6px;
        color: #94a3b8;
        font-size: 12px;
        cursor: pointer;
        transition: all 0.15s;
        font-family: inherit;
      }

      .st-footer-btn:hover {
        background: rgba(255,255,255,0.08);
        color: white;
      }

      .st-footer-btn svg {
        width: 14px;
        height: 14px;
      }

      .st-footer-icons {
        display: flex;
        gap: 2px;
      }

      @media (max-width: 1400px) {
        #studytube-panel {
          width: 360px;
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

  function resetForNewVideo() {
    const videoId = getVideoId();
    if (!videoId || videoId === currentVideoId) return;

    console.log('[StudyTube] Video changed to:', videoId);

    if (analysisCache[videoId]) {
      console.log('[StudyTube] Restoring cached analysis');
      analysisResult = analysisCache[videoId].analysis;
      transcriptData = analysisCache[videoId].transcript;
      currentVideoId = videoId;
    } else {
      analysisResult = null;
      transcriptData = null;
      currentVideoId = null;
    }

    chatMessages = [];
    currentTab = 'summary';

    const titleEl = document.getElementById('st-video-title');
    if (titleEl) {
      setTimeout(() => {
        titleEl.textContent = getVideoTitle();
      }, 1000);
    }

    updateTabUI();
    updateContent();
  }

  function init() {
    const videoId = getVideoId();
    if (!videoId) return;

    console.log('[StudyTube] Initializing panel for video:', videoId);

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
        resetForNewVideo();
        if (!panel) {
          init();
        } else if (panel.style.display === 'none') {
          panel.style.display = 'flex';
          adjustYouTubeLayout();
        }
      }
    }
  }).observe(document, { subtree: true, childList: true });

  document.addEventListener('yt-navigate-finish', () => {
    console.log('[StudyTube] yt-navigate-finish event');
    if (getVideoId()) {
      if (!panel) {
        init();
      } else {
        resetForNewVideo();
      }
    }
  });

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
      } else if (panel.style.display === 'none') {
        panel.style.display = 'flex';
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
