let popupWindowId = null;

// On install, create both alarms
chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('open_popup', {
    delayInMinutes: 0,
    periodInMinutes: 10, // Open every 1 minute
  });

  chrome.alarms.create('close_popup', {
    delayInMinutes: 0.5, // Close 30 seconds later
    periodInMinutes: 1,  // Adjust to match open interval timing
  });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'open_popup') {
    console.log('Opening popup window...');
    // if (popupWindowId === null) {
    //   const win = await chrome.windows.create({
    //     url: 'scroll.html',
    //     type: 'popup',
    //     width: 420,
    //     height: 84,
    //   });
    //   popupWindowId = win.id;
    // }
  }

  if (alarm.name === 'close_popup') {
    console.log('Closing popup window...');
    // if (popupWindowId !== undefined && popupWindowId !== null) {
    //   await chrome.windows.remove(popupWindowId);
    //   popupWindowId = null;
    // }
  }
});

chrome.windows.onRemoved.addListener((closedWindowId) => {
  // if (closedWindowId === popupWindowId) {
  //   console.log('Popup window closed manually by user.');
  //   popupWindowId = null;
  // }
});
