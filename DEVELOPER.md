# 👨‍💻 Aura Developer Guide

## Project Structure

```
aura-extension/
├── dist/                    # Build output (load into Chrome)
├── src/
│   ├── App.jsx             # Main UI component (side panel)
│   ├── App.css             # Styling + animations
│   ├── content.js          # Injects into webpages
│   ├── background.js       # Extension lifecycle
│   ├── worker.js           # AI model inference
│   ├── main.jsx            # React entry point
│   └── index.css           # Tailwind imports
├── index.html              # HTML template
├── manifest.json           # Chrome extension config
├── vite.config.js          # Build configuration
├── tailwind.config.js      # Tailwind setup
├── package.json            # Dependencies
└── README/INSTALLATION.md  # Documentation
```

---

## File-by-File Breakdown

### 1️⃣ `manifest.json`
**Purpose**: Tells Chrome what your extension does and what it needs

```json
{
  "manifest_version": 3,
  "name": "Aura: Cognitive Scaffold",
  "permissions": ["activeTab", "scripting", "storage", "sidePanel"],
  "background": { "service_worker": "src/background.js" },
  "content_scripts": [{ "matches": ["<all_urls>"], "js": ["src/content.js"] }],
  "side_panel": { "default_path": "index.html" }
}
```

**Key sections**:
- `permissions` - What the extension can access
- `background` - Runs in the background (background.js)
- `content_scripts` - Injects into webpages (content.js)
- `side_panel` - Opens UI on right side

**When to modify**:
- Adding new permissions
- Registering new background scripts
- Changing icon paths

---

### 2️⃣ `src/App.jsx`
**Purpose**: Main React component (the UI users see)

```jsx
function App() {
  // State for UI
  const [cognitiveProfile, setCognitiveProfile] = useState(null);
  const [features, setFeatures] = useState({...});
  
  // Load saved settings from Chrome storage
  useEffect(() => {
    chrome.storage.local.get(['cognitiveProfile', 'features'], (result) => {...});
  }, []);
  
  // Send commands to content.js
  const sendToPage = (type, payload) => {
    chrome.tabs.sendMessage(tabId, { type, ...payload });
  };
  
  // AI Summarization
  const handleSummarize = async () => {
    // 1. Read page content
    // 2. Send to worker.js
    // 3. Display summary
  };
}
```

**Key functions**:
- `sendToPage()` - Communicates with content.js
- `handleSummarize()` - Triggers AI
- `toggleFeature()` - Enables/disables features
- `handleQuizSubmit()` - Saves Cognitive Profile

**When to modify**:
- Adding new UI buttons
- Changing feature toggles
- Adjusting the quiz questions
- Styling changes

---

### 3️⃣ `src/content.js`
**Purpose**: Injects code into webpages (runs on every site)

```javascript
// Message listener - receives commands from App.jsx
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "READ_PAGE") {
    // Extract article text using @mozilla/readability
    const reader = new Readability(documentClone);
    const article = reader.parse();
    sendResponse({ text: article.textContent });
  }
  
  if (message.type === "TOGGLE_BIONIC") {
    applyBionic(); // Bold first half of words
  }
  
  if (message.type === "ENABLE_FOCUS_MODE") {
    enableFocusMode(); // Show reading guide
  }
});

// Feature implementations
function applyBionic() { /* Bold first half */ }
function applyDyslexia() { /* Add spacing */ }
function enableFocusMode() { /* Show guide */ }
```

**Key functions**:
- Message listener - Receives commands from UI
- `applyBionic()` - Transforms DOM for Bionic Reading
- `applyDyslexia()` - Increases spacing
- `enableFocusMode()` - Shows animated guide

**When to modify**:
- Adding new reading features
- Improving DOM manipulation
- Supporting new webpage structures

---

### 4️⃣ `src/worker.js`
**Purpose**: Runs AI model in a separate thread (heavy computation)

```javascript
import { pipeline, env } from "@xenova/transformers";

let summarizer = null;

self.onmessage = async (e) => {
  const { text } = e.data;
  
  // Load model (first time only)
  if (!summarizer) {
    summarizer = await pipeline(
      'summarization',
      'Xenova/distilbart-cnn-6-6', // ← Change model here
      { quantized: true }
    );
  }
  
  // Run inference
  const result = await summarizer(text, {
    max_new_tokens: 100,
    chunk_length: 512,
  });
  
  // Send result back to main thread
  self.postMessage({ summary: result[0].summary_text });
};
```

**Key concepts**:
- Web Worker - Runs in background thread
- Xenova/transformers - ONNX.js for local inference
- Model loading - Cached after first use
- Message passing - Async communication with main thread

**When to modify**:
- Switching AI models
- Tuning summarization parameters
- Adding new AI tasks (translation, QA, etc.)

**Available models**:
```javascript
// Summarization
'Xenova/distilbart-cnn-6-6'     // Fast, ~50MB
'Xenova/bart-large-cnn'          // Better quality, slower, 400MB

// Question Answering
'Xenova/distilbert-base-uncased-distilled-squad'

// Text Generation
'Xenova/DistilGPT2'

// Find all: https://huggingface.co/Xenova
```

---

### 5️⃣ `src/background.js`
**Purpose**: Service worker (handles extension lifecycle)

```javascript
// Open side panel when icon clicked
chrome.action.onClicked.addListener(async (tab) => {
  await chrome.sidePanel.open({ tabId: tab.id });
});

// Optional: Handle installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('Aura installed!');
  }
});
```

**Key functions**:
- Icon click handler - Opens side panel
- Installation handler - First-time setup

**When to modify**:
- Changing how extension opens
- Adding startup logic
- Handling permissions changes

---

### 6️⃣ `src/App.css`
**Purpose**: Global styles + animations

```css
/* Custom animations */
@keyframes fadeIn { /* ... */ }
@keyframes slideInFromBottom { /* ... */ }

/* Focus Mode styles */
#aura-focus-guide { /* Animated reading guide */ }
aura-focus-block { /* Highlighted blocks */ }

/* Bionic Reading */
aura-bionic b { /* Bold styling */ }

/* Form elements */
input[type="range"] { /* Custom slider */ }
input[type="checkbox"] { /* Custom checkbox */ }
```

**When to modify**:
- Changing animations
- Updating color scheme
- Styling custom elements
- Dark mode adjustments

---

## Communication Flow

### How Components Talk to Each Other:

```
User clicks button in App.jsx
    ↓
sendToPage() sends message via chrome.tabs.sendMessage()
    ↓
content.js receives message in onMessage listener
    ↓
content.js calls applyFeature() function
    ↓
DOM is modified directly (DOM Manipulation)
    ↓
User sees change on webpage
```

### For AI Summarization:

```
User clicks "AI Summary"
    ↓
handleSummarize() gets page text
    ↓
Sends text to worker.js via worker.postMessage()
    ↓
worker.js loads AI model (first time)
    ↓
model.summarize(text)
    ↓
worker.postMessage({ summary: result })
    ↓
App.jsx receives and displays summary
```

---

## Common Tasks

### ➕ Add a New Feature Button

1. **Add to UI** (src/App.jsx):
```jsx
<button onClick={() => toggleFeature('newFeature')}>
  <Icon size={20} />
  <div>
    <p>Feature Name</p>
    <p>Description</p>
  </div>
</button>
```

2. **Add to state** (src/App.jsx):
```jsx
const [features, setFeatures] = useState({
  // ... existing
  newFeature: false
});
```

3. **Add command handler** (src/content.js):
```javascript
if (message.type === "ENABLE_NEW_FEATURE") {
  enableNewFeature();
}
```

4. **Implement feature** (src/content.js):
```javascript
function enableNewFeature() {
  // DOM manipulation here
  document.querySelectorAll('p').forEach(el => {
    // Modify element
  });
}
```

---

### 🤖 Switch to a Better AI Model

In `src/worker.js`:
```javascript
// Change this line:
summarizer = await pipeline(
  'summarization',
  'Xenova/distilbart-cnn-12-6',  // ← Better quality
  { quantized: true }
);

// Or use a different task:
const qa = await pipeline('question-answering', 'Xenova/distilbert...');
```

---

### 🎨 Customize Colors

In `src/App.jsx`, update Tailwind classes:
```jsx
// Change primary color
className="bg-indigo-600"  // ← Change to bg-blue-600, bg-purple-600, etc.
className="text-indigo-600"
```

Or in `tailwind.config.js`:
```javascript
theme: {
  extend: {
    colors: {
      aura: {
        primary: "#YOUR_COLOR",
      }
    }
  }
}
```

---

### 🧪 Test a Feature on a Website

1. **Build the extension**:
```bash
npm run build
```

2. **Reload at `chrome://extensions/`**:
   - Find Aura
   - Click the refresh icon

3. **Open a test website** (Wikipedia, Medium, news site)

4. **Open DevTools** (F12)
   - Console tab shows any errors
   - Look for `console.log()` output from content.js

5. **Open Aura side panel** by clicking the icon

6. **Test your feature**

---

## Debugging Tips

### View Content Script Errors:
1. Go to `chrome://extensions/`
2. Find Aura
3. Click "Details"
4. Scroll down and click "Errors"

### View Extension Errors:
1. Go to `chrome://extensions/`
2. Find Aura
3. Click "Details"
4. Scroll down and click "View background page"
5. Check the Console

### Add Logging:
```javascript
// In content.js
console.log('Feature enabled!', document.body); // Shows in Chrome DevTools

// In worker.js
self.postMessage({ status: 'loading', progress: 50 }); // Send to App

// In App.jsx
console.log('Button clicked', features);
```

### Check Stored Data:
```javascript
// In App.jsx
chrome.storage.local.get(null, (data) => {
  console.log('All stored data:', data);
});
```

---

## Performance Tips

### Optimize DOM Manipulation:
❌ Slow (loops and touches DOM each time):
```javascript
document.querySelectorAll('p').forEach(p => {
  p.style.color = 'red';  // DOM update each iteration
});
```

✅ Fast (batch DOM updates):
```javascript
const style = document.createElement('style');
style.textContent = `p { color: red !important; }`;
document.head.appendChild(style);
```

### Cache Workers:
```javascript
// Good - Worker reused
const workerRef = useRef(null);
useEffect(() => {
  workerRef.current = new Worker(url);
  return () => workerRef.current.terminate();
}, []);
```

### Lazy Load Models:
The AI model only loads when summarize button is clicked (already implemented ✓)

---

## Build & Deployment

### Local Testing:
```bash
npm run build
# Load dist/ at chrome://extensions/
```

### Production Build:
```bash
npm run build
# Minified & optimized automatically
```

### Release Checklist:
- [ ] Tests pass (manual testing on 5+ websites)
- [ ] No console errors
- [ ] Privacy review (no external API calls)
- [ ] Accessibility check (keyboard nav, screen reader)
- [ ] Update version in manifest.json
- [ ] Document changes in CHANGELOG.md

---

## Resources

### Learning:
- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)
- [React Docs](https://react.dev/)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)
- [Transformers.js GitHub](https://github.com/xenova/transformers.js)

### Tools:
- [Chrome DevTools](https://developer.chrome.com/docs/devtools/)
- [Vite Docs](https://vitejs.dev/)
- [Hugging Face Models](https://huggingface.co/Xenova)

### Testing:
- Test on different browsers (Chrome, Edge, Brave use Chromium)
- Test on different websites (news, blogs, academic papers, docs)
- Test with keyboard only (no mouse)
- Test with screen readers (NVDA on Windows)

---

## Need Help?

### Common Issues:

| Problem | Solution |
|---------|----------|
| "Extension not found" | Rebuild with `npm run build` and reload at chrome://extensions/ |
| AI summary is slow | First run downloads model (~50MB), subsequent runs are faster |
| Features don't work on a site | Some sites block content scripts; try another website |
| Chrome won't load unpacked | Make sure you selected the `dist/` folder, not the project root |
| Dark mode doesn't apply | Check that darkMode feature is enabled in settings |

---

**Have fun building! 🚀 Remember: accessibility is a feature, not an afterthought.**
