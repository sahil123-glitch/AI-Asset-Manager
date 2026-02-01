/**
 * YouTube Study Assistant - Content Script
 * Runs on YouTube video pages to extract video information
 */

(function() {
  'use strict';

  /**
   * Extract video ID from YouTube URL
   */
  function getVideoId() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('v');
  }

  /**
   * Get video title from the page
   */
  function getVideoTitle() {
    const titleElement = document.querySelector('h1.ytd-video-primary-info-renderer yt-formatted-string') ||
                         document.querySelector('h1.title') ||
                         document.querySelector('meta[name="title"]');
    
    if (titleElement) {
      return titleElement.textContent || titleElement.getAttribute('content') || '';
    }
    return document.title.replace(' - YouTube', '');
  }

  /**
   * Listen for messages from popup or background script
   */
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getVideoInfo') {
      const videoId = getVideoId();
      const videoTitle = getVideoTitle();
      
      sendResponse({
        videoId: videoId,
        videoTitle: videoTitle,
        url: window.location.href,
        isYouTubeVideo: !!videoId
      });
    }
    return true;
  });

  /**
   * Notify background script when navigating to a new video
   */
  let lastVideoId = getVideoId();
  
  const observer = new MutationObserver(() => {
    const currentVideoId = getVideoId();
    if (currentVideoId !== lastVideoId) {
      lastVideoId = currentVideoId;
      chrome.runtime.sendMessage({
        action: 'videoChanged',
        videoId: currentVideoId,
        videoTitle: getVideoTitle()
      });
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  console.log('YouTube Study Assistant: Content script loaded');
})();
