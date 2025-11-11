const DEFAULT_PREFS = {
  intervalMinutes: 1,
  dwellSeconds: 30,
  symbols: ['BTC', 'ETH', 'SOL']
};

let ALL_COINS_CACHE = [];
async function fetchAllCoins() {
  try {
    const res = await fetch('http://localhost:4271/api/crypto/all');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const arr = Array.isArray(data) ? data : [];
    ALL_COINS_CACHE = arr;
    return arr;
  } catch (e) {
    console.warn('Failed to load all coins', e);
    return ALL_COINS_CACHE || [];
  }
}

function $(id) { return document.getElementById(id); }

async function getPrefs() {
  const { prefs } = await chrome.storage.local.get('prefs');
  return { ...DEFAULT_PREFS, ...(prefs || {}) };
}

async function setPrefs(prefs) {
  await chrome.storage.local.set({ prefs });
}

function getFallbackIcon() {
  try { return chrome.runtime.getURL('icons/g111.png'); } catch { return ''; }
}

function renderCoinGrid(allCoins, selected) {
  const container = $('coins');
  container.innerHTML = '';
  const list = (Array.isArray(allCoins) && allCoins.length) ? allCoins : [];
  list.forEach(c => {
    const sym = c.symbol || '';
    const name = c.name || '';
    const img = c.imageUrl || getFallbackIcon();
    const div = document.createElement('div');
    div.className = 'coin';
    div.innerHTML = `<label class="row"><input type="checkbox" value="${sym}" ${selected.includes(sym) ? 'checked' : ''}/> <img src="${img}" alt="${name || sym}"> <span class="sym">${sym}</span> <span class="nm" style="opacity:.7">${name}</span></label>`;
    container.appendChild(div);
  });
}

function readSelectedSymbols() {
  return Array.from(document.querySelectorAll('#coins input[type=checkbox]:checked')).map(el => el.value);
}

async function init() {
  const prefs = await getPrefs();
  $('interval').value = String(prefs.intervalMinutes);
  $('dwell').value = String(prefs.dwellSeconds);
  const allCoins = await fetchAllCoins();
  const initialSelected = prefs.symbols || DEFAULT_PREFS.symbols;
  renderCoinGrid(allCoins, initialSelected);

  // Re-render preview when selection changes in the grid
  let previewDebounce;
  $('coins').addEventListener('change', () => {
    clearTimeout(previewDebounce);
    previewDebounce = setTimeout(() => renderSelectedPreview(readSelectedSymbols()), 200);
  });

  // Search filter
  const searchEl = $('coinSearch');
  if (searchEl) {
    let searchDebounce;
    searchEl.addEventListener('input', () => {
      clearTimeout(searchDebounce);
      const q = searchEl.value.trim().toLowerCase();
      searchDebounce = setTimeout(() => {
        const selected = readSelectedSymbols();
        const filtered = !q ? ALL_COINS_CACHE : ALL_COINS_CACHE.filter(c => {
          const sym = (c.symbol || '').toLowerCase();
          const name = (c.name || '').toLowerCase();
          return sym.includes(q) || name.includes(q);
        });
        renderCoinGrid(filtered, selected);
      }, 150);
    });
  }

  $('save').addEventListener('click', async () => {
    const nextPrefs = {
      intervalMinutes: Math.max(1, parseInt($('interval').value, 10) || DEFAULT_PREFS.intervalMinutes),
      dwellSeconds: Math.max(5, parseInt($('dwell').value, 10) || DEFAULT_PREFS.dwellSeconds),
      symbols: readSelectedSymbols()
    };
    await setPrefs(nextPrefs);
    $('status').textContent = 'Saved';
    setTimeout(() => $('status').textContent = '', 1500);
    renderSelectedPreview(nextPrefs.symbols);
  });

  // Initial preview render
  renderSelectedPreview(initialSelected);
}

async function renderSelectedPreview(symbols) {
  const el = document.getElementById('selectedPreview');
  if (!el) return;
  const list = Array.isArray(symbols) ? symbols.filter(Boolean) : [];
  if (!list.length) {
    el.innerHTML = '<span style="opacity:.7">No coins selected</span>';
    return;
  }
  try {
    const url = 'http://localhost:4271/api/crypto/selected?coins=' + encodeURIComponent(list.join(','));
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const arr = Array.isArray(data) ? data : [];
    el.innerHTML = arr.map(c => {
      const price = typeof c.price === 'number' ? c.price.toFixed(2) : c.price;
      const pct = typeof c.changePercent24h === 'number' ? c.changePercent24h.toFixed(2) : c.changePercent24h;
      const dir = (typeof c.changePercent24h === 'number' && c.changePercent24h < 0) ? 'down' : 'up';
      const arrow = dir === 'down' ? '▼' : '▲';
      const img = c.imageUrl || getFallbackIcon();
      return `<div class="row" style="justify-content:space-between"><span><img src="${img}" alt="${c.name || c.symbol}" style="width:16px;height:16px;border-radius:50%;vertical-align:middle;margin-right:6px;">${c.symbol}</span><span>$${price} <span class="${dir}">${arrow} ${pct}%</span></span></div>`;
    }).join('');
  } catch (e) {
    console.warn('Failed to load selected preview', e);
    el.innerHTML = '<span style="opacity:.7">Unable to load prices</span>';
  }
}

init();
