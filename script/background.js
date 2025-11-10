// Schedule alarms to show/hide the in-page ticker overlay
function ensureAlarms() {
  chrome.alarms.getAll((alarms) => {
    const names = new Set(alarms.map(a => a.name));
    if (!names.has('open_popup')) {
      chrome.alarms.create('open_popup', {
        delayInMinutes: 0,
        periodInMinutes: 1,
      });
      console.log('[ticker] open_popup alarm created');
    }
    if (!names.has('close_popup')) {
      chrome.alarms.create('close_popup', {
        delayInMinutes: 0.5,
        periodInMinutes: 1,
      });
      console.log('[ticker] close_popup alarm created');
    }
  });
}

// Immediately show the ticker on the active tab (with injection fallback)
async function showTickerOnActiveTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab || !tab.id) return;
    const url = tab.url || '';
    if (!/^https?:\/\//.test(url)) return; // skip restricted pages
    chrome.tabs.sendMessage(tab.id, { type: 'SHOW_TICKER' }, async () => {
      if (chrome.runtime.lastError) {
        try {
          await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['script/content.js'] });
          chrome.tabs.sendMessage(tab.id, { type: 'SHOW_TICKER' });
        } catch (err) {
          console.error('Failed to inject ticker content script:', err);
        }
      }
    });
  } catch (e) {
    console.error('showTickerOnActiveTab error', e);
  }
}
chrome.runtime.onInstalled.addListener(() => {
  ensureAlarms();
  showTickerOnActiveTab();
  try {
    chrome.contextMenus.create({ id: 'toggle_ticker', title: 'Toggle Crypto Ticker', contexts: ['action'] });
  } catch (e) { /* ignore */ }
});

// Ensure alarms are set when the browser starts
chrome.runtime.onStartup.addListener(() => {
  ensureAlarms();
  showTickerOnActiveTab();
});

// Ensure alarms are created when the service worker loads (including after extension reload)
ensureAlarms();
showTickerOnActiveTab();

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'open_popup') {
    console.log('Trigger SHOW_TICKER on active tab');
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab || !tab.id) return;
    const url = tab.url || '';
    if (!/^https?:\/\//.test(url)) return; // skip restricted pages

    chrome.tabs.sendMessage(tab.id, { type: 'SHOW_TICKER' }, async () => {
      if (chrome.runtime.lastError) {
        try {
          await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['script/content.js'] });
          chrome.tabs.sendMessage(tab.id, { type: 'SHOW_TICKER' });
        } catch (err) {
          console.error('Failed to inject ticker content script:', err);
        }
      }
    });
  }

  if (alarm.name === 'close_popup') {
    console.log('Trigger HIDE_TICKER on active tab');
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab || !tab.id) return;
    const url = tab.url || '';
    if (!/^https?:\/\//.test(url)) return;

    chrome.tabs.sendMessage(tab.id, { type: 'HIDE_TICKER' }, async () => {
      if (chrome.runtime.lastError) {
        try {
          await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['script/content.js'] });
          chrome.tabs.sendMessage(tab.id, { type: 'HIDE_TICKER' });
        } catch (err) {
          console.error('Failed to inject ticker content script:', err);
        }
      }
    });
  }
});
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== 'toggle_ticker') return;
  if (!tab || !tab.id) {
    const [active] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    tab = active;
  }
  if (!tab || !tab.id) return;
  const url = tab.url || '';
  if (!/^https?:\/\//.test(url)) return;
  chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_TICKER' }, async () => {
    if (chrome.runtime.lastError) {
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['script/content.js'] });
        chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_TICKER' });
      } catch (err) {
        console.error('Failed to inject ticker content script:', err);
      }
    }
  });
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'toggle-ticker') return;
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab || !tab.id) return;
  const url = tab.url || '';
  if (!/^https?:\/\//.test(url)) return;
  chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_TICKER' }, async () => {
    if (chrome.runtime.lastError) {
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['script/content.js'] });
        chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_TICKER' });
      } catch (err) {
        console.error('Failed to inject ticker content script:', err);
      }
    }
  });
});

// Toggle overlay when clicking the toolbar (action) icon
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab || !tab.id) {
    const [active] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    tab = active;
  }
  if (!tab || !tab.id) return;
  const url = tab.url || '';
  if (!/^https?:\/\//.test(url)) return;
  chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_TICKER' }, async () => {
    if (chrome.runtime.lastError) {
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['script/content.js'] });
        chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_TICKER' });
      } catch (err) {
        console.error('Failed to inject ticker content script:', err);
      }
    }
  });
});
