const DEFAULT_PREFS = {
  intervalMinutes: 1,
  dwellSeconds: 30,
  symbols: ['BTC', 'ETH', 'SOL']
};

async function getPrefs() {
  const { prefs } = await chrome.storage.local.get('prefs');
  return { ...DEFAULT_PREFS, ...(prefs || {}) };
}

// Configure alarms from saved preferences
async function configureAlarmsFromPrefs() {
  const prefs = await getPrefs();
  await chrome.alarms.clear('open_popup');
  await chrome.alarms.clear('close_popup');
  chrome.alarms.create('open_popup', {
    delayInMinutes: 0,
    periodInMinutes: Math.max(1, prefs.intervalMinutes)
  });
  chrome.alarms.create('close_popup', {
    delayInMinutes: Math.max(0.0833, prefs.dwellSeconds / 60),
    periodInMinutes: Math.max(1, prefs.intervalMinutes)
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
chrome.runtime.onInstalled.addListener(async () => {
  const { prefs } = await chrome.storage.local.get('prefs');
  if (!prefs) {
    await chrome.storage.local.set({ prefs: DEFAULT_PREFS });
  }
  await configureAlarmsFromPrefs();
  showTickerOnActiveTab();
  try {
    chrome.contextMenus.create({ id: 'toggle_ticker', title: 'Toggle Crypto Ticker', contexts: ['action'] });
  } catch (e) { /* ignore */ }
});

// Ensure alarms are set when the browser starts
chrome.runtime.onStartup.addListener(async () => {
  await configureAlarmsFromPrefs();
  showTickerOnActiveTab();
});

// Ensure alarms are created when the service worker loads (including after extension reload)
configureAlarmsFromPrefs();
showTickerOnActiveTab();

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'open_popup') {
    console.log('Trigger SHOW_TICKER on active tab');
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab || !tab.id) return;
    const url = tab.url || '';
    if (!/^https?:\/\//.test(url)) return; // skip restricted pages

    const prefs = await getPrefs();
    chrome.tabs.sendMessage(tab.id, { type: 'SHOW_TICKER', prefs }, async () => {
      if (chrome.runtime.lastError) {
        try {
          await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['script/content.js'] });
          chrome.tabs.sendMessage(tab.id, { type: 'SHOW_TICKER', prefs });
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
  const prefs = await getPrefs();
  chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_TICKER', prefs }, async () => {
    if (chrome.runtime.lastError) {
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['script/content.js'] });
        chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_TICKER', prefs });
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
  const prefs = await getPrefs();
  chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_TICKER', prefs }, async () => {
    if (chrome.runtime.lastError) {
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['script/content.js'] });
        chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_TICKER', prefs });
      } catch (err) {
        console.error('Failed to inject ticker content script:', err);
      }
    }
  });
});

// With default_popup set to panel.html, clicking the icon opens the popup automatically.

// Reconfigure alarms when preferences change
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.prefs) {
    configureAlarmsFromPrefs();
  }
});
