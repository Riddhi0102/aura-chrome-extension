// Background service worker for Aura extension
// Opens the side panel when the extension icon is clicked

chrome.action.onClicked.addListener(async (tab) => {
  try {
    await chrome.sidePanel.open({ tabId: tab.id });
  } catch (error) {
    console.error('Error opening side panel:', error);
  }
});

// Handle installation event for future features
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('Aura extension installed successfully!');
  }
});