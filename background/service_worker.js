chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'OPEN_PROBLEM_LIST') {
    const payload = request.payload || {};
    payload.updatedAt = Date.now();
    
    chrome.storage.local.set({ current_problem_pack: payload }, () => {
      if (chrome.runtime.lastError) {
        console.error("Error saving problem pack:", chrome.runtime.lastError);
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
        return;
      }
      
      const listUrl = chrome.runtime.getURL('list/list.html');
      chrome.tabs.create({ url: listUrl, active: true }, (tab) => {
        sendResponse({ success: true, tabId: tab ? tab.id : undefined });
      });
    });

    return true;
  }

  sendResponse({ success: false, error: 'Unknown action' });
});
