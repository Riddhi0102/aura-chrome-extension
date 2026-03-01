import React, { useState, useEffect } from 'react';
import { Brain, Eye, Type, Zap, Settings, Home, ChevronRight } from 'lucide-react';
import './App.css';

const sendToPage = (type, payload = {}) => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0]) return;
    try {
      chrome.tabs.sendMessage(tabs[0].id, { type, ...payload });
    } catch (err) {
      console.error('Send message error:', err);
    }
  });
};

function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [features, setFeatures] = useState({
    bionicReading: false,
    dyslexiaFont: false,
    focusMode: false,
    heatmap: false,
  });

  useEffect(() => {
    chrome.storage.local.get(['features'], (result) => {
      if (result.features) setFeatures(result.features);
    });
  }, []);

  const handleSummarize = async () => {
    setLoading(true);
    setSummary('📖 Extracting article...');

    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tabs[0]) {
        setSummary('❌ No active tab');
        setLoading(false);
        return;
      }

      chrome.tabs.sendMessage(tabs[0].id, { type: 'READ_PAGE' }, (response) => {
        if (chrome.runtime.lastError) {
          console.error('Content script error:', chrome.runtime.lastError);
          setSummary('❌ Could not access page. Reload webpage and try again.');
          setLoading(false);
          return;
        }

        if (!response || !response.summary) {
          setSummary('❌ Could not generate summary');
          setLoading(false);
          return;
        }

        console.log('✅ Summary generated:', response.summary.substring(0, 100));
        setSummary(response.summary);
        setLoading(false);
      });
    } catch (err) {
      console.error('Summary error:', err);
      setSummary('❌ Error: ' + err.message);
      setLoading(false);
    }
  };

  const toggleFeature = (feature) => {
    const newFeatures = { ...features, [feature]: !features[feature] };
    setFeatures(newFeatures);
    chrome.storage.local.set({ features: newFeatures });

    if (feature === 'bionicReading') {
      sendToPage('TOGGLE_BIONIC', { enabled: newFeatures[feature] });
    } else if (feature === 'dyslexiaFont') {
      sendToPage('TOGGLE_DYSLEXIA', { enabled: newFeatures[feature] });
    } else if (feature === 'focusMode') {
      sendToPage('ENABLE_FOCUS_MODE', { enabled: newFeatures[feature] });
    } else if (feature === 'heatmap') {
      sendToPage('ENABLE_HEATMAP', { enabled: newFeatures[feature] });
    }
  };

  return (
    <div className="aura-container">
      {/* Header */}
      <div className="aura-header">
        <div className="aura-logo">
          <Brain size={28} className="logo-icon" />
          <div>
            <div className="logo-title">Aura</div>
            <div className="logo-subtitle">Cognitive Reading</div>
          </div>
        </div>
        <button 
          className="header-btn"
          onClick={() => setCurrentPage(currentPage === 'home' ? 'settings' : 'home')}
        >
          {currentPage === 'home' ? <Settings size={20} /> : <Home size={20} />}
        </button>
      </div>

      {/* Main Content */}
      {currentPage === 'home' ? (
        <div className="aura-content">
          {/* Summary Section */}
          <div className="section">
            <button 
              className={`feature-btn summary-btn ${loading ? 'loading' : ''}`}
              onClick={handleSummarize}
              disabled={loading}
            >
              <div className="btn-icon">✨</div>
              <div className="btn-text">
                <div className="btn-title">{loading ? 'Summarizing...' : 'Quick Summary'}</div>
                <div className="btn-subtitle">Extract key points</div>
              </div>
              <ChevronRight size={16} className="btn-arrow" />
            </button>

            {summary && (
              <div className="summary-box">
                <div className="summary-title">📌 Summary</div>
                <div className="summary-text">{summary}</div>
              </div>
            )}
          </div>

          {/* Reading Features */}
          <div className="section">
            <div className="section-title">Reading Tools</div>

            <button 
              className={`feature-btn ${features.bionicReading ? 'active' : ''}`}
              onClick={() => toggleFeature('bionicReading')}
            >
              <div className={`btn-icon ${features.bionicReading ? 'active' : ''}`}>
                <Eye size={18} />
              </div>
              <div className="btn-text">
                <div className="btn-title">Bionic Reading</div>
                <div className="btn-subtitle">Bold focal points</div>
              </div>
              <div className={`toggle ${features.bionicReading ? 'on' : 'off'}`}></div>
            </button>

            <button 
              className={`feature-btn ${features.dyslexiaFont ? 'active' : ''}`}
              onClick={() => toggleFeature('dyslexiaFont')}
            >
              <div className={`btn-icon ${features.dyslexiaFont ? 'active' : ''}`}>
                <Type size={18} />
              </div>
              <div className="btn-text">
                <div className="btn-title">Clear Font</div>
                <div className="btn-subtitle">Better spacing</div>
              </div>
              <div className={`toggle ${features.dyslexiaFont ? 'on' : 'off'}`}></div>
            </button>

            <button 
              className={`feature-btn ${features.focusMode ? 'active' : ''}`}
              onClick={() => toggleFeature('focusMode')}
            >
              <div className={`btn-icon ${features.focusMode ? 'active' : ''}`}>
                <Zap size={18} />
              </div>
              <div className="btn-text">
                <div className="btn-title">Focus Mode</div>
                <div className="btn-subtitle">Line guide</div>
              </div>
              <div className={`toggle ${features.focusMode ? 'on' : 'off'}`}></div>
            </button>

            <button 
              className={`feature-btn ${features.heatmap ? 'active' : ''}`}
              onClick={() => toggleFeature('heatmap')}
            >
              <div className={`btn-icon ${features.heatmap ? 'active' : ''}`}>
                🔥
              </div>
              <div className="btn-text">
                <div className="btn-title">Heatmap</div>
                <div className="btn-subtitle">Track reading focus</div>
              </div>
              <div className={`toggle ${features.heatmap ? 'on' : 'off'}`}></div>
            </button>
          </div>

          <div className="section info-section">
            <p>💡 Mix and match features that help you read better</p>
          </div>
        </div>
      ) : (
        /* Settings Page */
        <div className="aura-content">
          <div className="section">
            <div className="section-title">About</div>
            <div className="settings-box">
              <p><strong>Version:</strong> 1.0.0</p>
              <p><strong>Privacy:</strong> All processing local</p>
              <p><strong>Cost:</strong> Free forever</p>
            </div>
          </div>

          <div className="section">
            <button 
              className="reset-btn"
              onClick={() => {
                chrome.storage.local.clear();
                setFeatures({ bionicReading: false, dyslexiaFont: false, focusMode: false, heatmap: false });
              }}
            >
              Reset Settings
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
