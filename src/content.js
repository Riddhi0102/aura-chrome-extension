import { Readability } from '@mozilla/readability';

// Simple text summarization using keyword frequency
function extractSummary(text) {
  if (!text || text.length < 200) return 'Text too short to summarize.';
  
  // Split into sentences
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [];
  if (sentences.length < 3) return text.substring(0, 300) + '...';
  
  // Clean sentences
  const cleanedSentences = sentences
    .map(s => s.trim())
    .filter(s => s.length > 20)
    .slice(0, 20); // Use only first 20 sentences for calculation
  
  // Create word frequency map
  const words = text.toLowerCase().split(/\W+/);
  const wordFreq = {};
  const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'is', 'are', 'was', 'were', 'be', 'been', 'by', 'this', 'that', 'if', 'it', 'from', 'as', 'about', 'which', 'who', 'what', 'when', 'where', 'why', 'how']);
  
  words.forEach(word => {
    if (word.length > 3 && !stopWords.has(word)) {
      wordFreq[word] = (wordFreq[word] || 0) + 1;
    }
  });
  
  // Score sentences
  const scoredSentences = cleanedSentences.map(sentence => {
    const sentenceWords = sentence.toLowerCase().split(/\W+/);
    const score = sentenceWords.reduce((sum, word) => sum + (wordFreq[word] || 0), 0) / sentenceWords.length;
    return { sentence: sentence.trim(), score };
  });
  
  // Get top sentences
  const summaryLength = Math.max(2, Math.min(4, Math.ceil(cleanedSentences.length / 3)));
  const topSentences = scoredSentences
    .sort((a, b) => b.score - a.score)
    .slice(0, summaryLength)
    .sort((a, b) => cleanedSentences.indexOf(a.sentence) - cleanedSentences.indexOf(b.sentence))
    .map(s => s.sentence);
  
  return topSentences.join(' ');
}

let dyslexiaEnabled = false;
let focusMode = false;
let heatmapEnabled = false;
let focusGuide = null;
let heatmapData = null;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  try {
    console.log('Content script received:', message.type);
    
    if (message.type === "READ_PAGE") {
      try {
        const documentClone = document.cloneNode(true);
        const reader = new Readability(documentClone);
        const article = reader.parse();

        const text = article?.textContent || document.body.innerText || '';
        console.log('Extracted text length:', text.length);
        
        // Generate summary locally
        const summary = extractSummary(text);
        console.log('Summary generated:', summary.substring(0, 100));
        
        sendResponse({
          text: text,
          summary: summary,
          title: article?.title || document.title
        });
      } catch (e) {
        console.error('Readability error:', e);
        const text = document.body.innerText || '';
        sendResponse({ 
          text: text, 
          summary: extractSummary(text),
          title: document.title 
        });
      }
    }

    if (message.type === "TOGGLE_DYSLEXIA") {
      dyslexiaEnabled = message.enabled;
      applyDyslexia();
    }

    if (message.type === "TOGGLE_BIONIC") {
      if (message.enabled) {
        applyBionic();
      } else {
        // Remove bionic styling
        document.querySelectorAll('aura-bionic').forEach(el => {
          el.replaceWith(...el.childNodes);
        });
      }
    }

    if (message.type === "ENABLE_FOCUS_MODE") {
      focusMode = !focusMode;
      if (focusMode) enableFocusMode();
      else disableFocusMode();
    }

    if (message.type === "ENABLE_HEATMAP") {
      heatmapEnabled = !heatmapEnabled;
      if (heatmapEnabled) enableHeatmap();
      else disableHeatmap();
    }

    if (message.type === "SET_LINE_SPACING") {
      document.body.style.lineHeight = message.spacing;
    }

    if (message.type === "SET_FONT_SIZE") {
      document.querySelectorAll('p, span, div, li, article, section').forEach(el => {
        if (el.style.fontSize === '') {
          el.style.fontSize = message.size + 'px';
        }
      });
    }
  } catch (error) {
    console.error('Content script error:', error);
    sendResponse({ error: error.message });
  }
});

function applyDyslexia() {
  if (dyslexiaEnabled) {
    document.body.style.lineHeight = "1.8";
    document.body.style.letterSpacing = "0.1em";
    
    // Add OpenDyslexic-like styling
    const style = document.createElement('style');
    style.id = 'dyslexia-font-style';
    style.textContent = `
      * {
        letter-spacing: 0.1em !important;
        word-spacing: 0.16em !important;
      }
    `;
    document.head.appendChild(style);
  } else {
    document.body.style.lineHeight = "";
    document.body.style.letterSpacing = "";
    const style = document.getElementById('dyslexia-font-style');
    if (style) style.remove();
  }
}

function applyBionic() {
  // Remove previous bionic styling
  document.querySelectorAll('aura-bionic').forEach(el => {
    el.replaceWith(...el.childNodes);
  });

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    null,
    false
  );

  let node;
  const nodesToReplace = [];
  
  while ((node = walker.nextNode())) {
    if (node.parentNode.tagName === "SCRIPT" || node.parentNode.tagName === "STYLE") continue;
    if (!node.nodeValue.trim()) continue;
    nodesToReplace.push(node);
  }

  nodesToReplace.forEach(node => {
    const words = node.nodeValue.split(/(\s+)/);
    const span = document.createElement("aura-bionic");
    
    words.forEach(word => {
      if (!/\S/.test(word)) {
        span.appendChild(document.createTextNode(word));
      } else {
        const mid = Math.ceil(word.length / 2);
        const bold = document.createElement('b');
        bold.textContent = word.slice(0, mid);
        span.appendChild(bold);
        span.appendChild(document.createTextNode(word.slice(mid)));
      }
    });

    node.parentNode.replaceChild(span, node);
  });
}

function enableFocusMode() {
  // Create focus guide element
  if (focusGuide) focusGuide.remove();

  focusGuide = document.createElement('div');
  focusGuide.id = 'aura-focus-guide';
  focusGuide.style.cssText = `
    position: fixed;
    top: 50%;
    left: 0;
    width: 100%;
    height: 4px;
    background: linear-gradient(90deg, transparent, #6366f1 50%, transparent);
    pointer-events: none;
    z-index: 10000;
    box-shadow: 0 0 20px rgba(99, 102, 241, 0.8);
    transform: translate(0, -50%);
  `;

  document.body.appendChild(focusGuide);
  console.log('Focus mode enabled');
}

function disableFocusMode() {
  if (focusGuide) focusGuide.remove();
  const style = document.getElementById('aura-focus-animations');
  if (style) style.remove();
}

// Behavioral heatmap tracking
const heatmapTracker = new Map(); // element -> { dwell: ms, reread: count, complexity: score }
let heatmapObserver = null;
let lastScrollY = 0;
let scrollHistoryY = [0];

function initBehavioralHeatmap() {
  // Track which paragraphs are visible and for how long (dwell time)
  const paragraphs = document.querySelectorAll('p, article, section, div[role="article"]');
  
  paragraphs.forEach((el, idx) => {
    el.setAttribute('data-aura-para-id', idx);
    heatmapTracker.set(el, { 
      dwell: 0, 
      reread: 0, 
      complexity: calculateReadabilityDifficulty(el),
      lastSeen: 0
    });
  });

  // IntersectionObserver to track dwell time
  heatmapObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        if (!entry.target.__startTime) {
          entry.target.__startTime = Date.now();
        }
      } else {
        if (entry.target.__startTime) {
          const dwellMs = Date.now() - entry.target.__startTime;
          const tracker = heatmapTracker.get(entry.target);
          if (tracker) {
            tracker.dwell += dwellMs;
            tracker.lastSeen = Date.now();
          }
          entry.target.__startTime = null;
        }
      }
    });
  }, { threshold: 0.3 });

  paragraphs.forEach(p => heatmapObserver.observe(p));

  // Track scroll for re-reading detection
  let scrollTimeoutId;
  document.addEventListener('scroll', () => {
    clearTimeout(scrollTimeoutId);
    const currentY = window.scrollY;
    
    // Detect re-reading: scrolling back up to previously seen content
    if (currentY < lastScrollY) {
      const rereadThreshold = 200; // pixels
      scrollHistoryY.forEach(pastY => {
        if (Math.abs(currentY - pastY) < rereadThreshold && currentY < lastScrollY) {
          // User scrolled back - find nearby paragraphs and increment reread count
          const paraElements = document.querySelectorAll('p, article, section, div[role="article"]');
          paraElements.forEach(para => {
            const rect = para.getBoundingClientRect();
            if (rect.top > -100 && rect.top < window.innerHeight + 100) {
              const tracker = heatmapTracker.get(para);
              if (tracker) tracker.reread += 1;
            }
          });
        }
      });
    }

    lastScrollY = currentY;
    scrollTimeoutId = setTimeout(() => {
      scrollHistoryY.push(currentY);
    }, 100);
  }, { passive: true });
}

function updateHeatmapColors() {
  document.querySelectorAll('[data-aura-para-id]').forEach(el => {
    const tracker = heatmapTracker.get(el);
    if (!tracker) return;

    // Normalize metrics
    // Dwell time: 0ms = 0, 5000ms = 1 (user spent time reading)
    const dwellScore = Math.min(1, tracker.dwell / 5000);
    
    // Re-reading: more re-reads = higher engagement
    const rereadsScore = Math.min(1, tracker.reread / 3);
    
    // Complexity score: 0 = easy, 1 = hard
    let complexityScore = 0;
    if (tracker.complexity === 'hard') complexityScore = 1;
    else if (tracker.complexity === 'medium') complexityScore = 0.5;
    
    // Combined engagement score (dwell + reread slightly weighted toward dwell)
    const engagementScore = (dwellScore * 0.7 + rereadsScore * 0.3);
    
    // Final intensity: combination of engagement and complexity
    // High engagement + high complexity = most important (red)
    // Low engagement + low complexity = least important (blue)
    const intensity = (engagementScore * 0.6 + complexityScore * 0.4);
    
    let bgColor;
    if (intensity < 0.15) {
      // Minimal attention + simple text: cool blue-gray
      bgColor = 'rgba(191, 219, 254, 0.4)'; // light blue
    } else if (intensity < 0.3) {
      // Low-medium attention: light blue
      bgColor = 'rgba(147, 197, 253, 0.5)'; // medium blue
    } else if (intensity < 0.45) {
      // Medium attention: yellow
      bgColor = 'rgba(253, 224, 71, 0.5)'; // yellow
    } else if (intensity < 0.65) {
      // High attention: orange
      bgColor = 'rgba(251, 146, 60, 0.6)'; // orange
    } else {
      // Very high attention + complex: red
      bgColor = 'rgba(248, 113, 113, 0.7)'; // red
    }

    el.style.backgroundColor = bgColor;
    el.setAttribute('data-aura-heatmap-intensity', intensity.toFixed(2));
  });
}

// Update heatmap colors every 3 seconds as reading progresses
let heatmapUpdateInterval;

function enableHeatmap() {
  // Add style for heatmap
  const style = document.createElement('style');
  style.id = 'aura-heatmap-style';
  style.textContent = `
    [data-aura-para-id] {
      transition: background-color 0.3s ease !important;
    }
  `;
  document.head.appendChild(style);

  initBehavioralHeatmap();
  updateHeatmapColors();

  // Update colors as reading progresses
  heatmapUpdateInterval = setInterval(updateHeatmapColors, 2000);

  console.log('🔥 Behavioral heatmap enabled: tracking dwell time, re-reading, and complexity');
}

function disableHeatmap() {
  const style = document.getElementById('aura-heatmap-style');
  if (style) style.remove();

  if (heatmapObserver) {
    heatmapObserver.disconnect();
    heatmapObserver = null;
  }

  if (heatmapUpdateInterval) {
    clearInterval(heatmapUpdateInterval);
  }

  document.querySelectorAll('[data-aura-para-id]').forEach(el => {
    el.style.backgroundColor = '';
    el.removeAttribute('data-aura-para-id');
    el.removeAttribute('data-aura-heatmap-intensity');
    el.__startTime = null;
  });

  heatmapTracker.clear();
  console.log('Heatmap disabled');
}

function calculateReadabilityDifficulty(element) {
  const style = window.getComputedStyle(element);
  const text = element.innerText || '';
  
  // Skip very short paragraphs
  if (text.length < 50) return 'easy';
  
  // Get metrics
  const fontSize = parseFloat(style.fontSize);
  const lineHeight = parseFloat(style.lineHeight) || fontSize * 1.5;
  
  let score = 0;

  // ONLY count severe issues
  
  // Font size much too small (< 12px is severe)
  if (fontSize < 12) score += 3;
  
  // Line height WAY too tight (< 1.2)
  const normalizedLineHeight = lineHeight / fontSize;
  if (normalizedLineHeight < 1.2) score += 3;

  // Only flag if MULTIPLE severe issues
  if (score >= 6) return 'hard';
  if (score >= 3) return 'medium';
  return 'easy';
}

// Track mouse movement for focus mode continuous update
document.addEventListener('mousemove', (e) => {
  if (focusGuide && focusMode) {
    focusGuide.style.top = (e.clientY - 2) + 'px';
  }
});