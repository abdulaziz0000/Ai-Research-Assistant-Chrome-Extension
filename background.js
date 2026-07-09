// background.js — service worker for AI Research Assistant

// Open the side panel when the toolbar icon is clicked (instead of a popup).
chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((err) => console.error('Failed to set panel behavior:', err));
});