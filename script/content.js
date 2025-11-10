// Inject an in-page ticker overlay similar to Pie sidebar
(function () {
  let rootEl = null;
  let autoScrollTimer = null;
  let refreshTimer = null;
  const DUMMY_MODE = true;
  const baseCoins = [
    { symbol: 'BTC', name: 'Bitcoin', price: 67319.23, changePercent24h: 1.2 },
    { symbol: 'ETH', name: 'Ethereum', price: 3520.54, changePercent24h: -0.8 },
    { symbol: 'USDT', name: 'Tether', price: 1.00, changePercent24h: 0.01 },
    { symbol: 'BNB', name: 'BNB', price: 612.13, changePercent24h: 0.4 },
    { symbol: 'SOL', name: 'Solana', price: 169.73, changePercent24h: -2.1 },
    { symbol: 'XRP', name: 'XRP', price: 0.64, changePercent24h: 0.9 },
    { symbol: 'DOGE', name: 'Dogecoin', price: 0.13, changePercent24h: -0.6 },
    { symbol: 'ADA', name: 'Cardano', price: 0.49, changePercent24h: 0.7 },
    { symbol: 'TRX', name: 'TRON', price: 0.11, changePercent24h: 0.2 },
    { symbol: 'MATIC', name: 'Polygon', price: 0.79, changePercent24h: -1.3 }
  ];

  function getFallbackIcon() {
    try { return chrome.runtime.getURL('icons/g111.png'); } catch { return ''; }
  }

  function randomDrift(value, pctRange = 1.5) {
    const pct = (Math.random() * pctRange) - (pctRange / 2);
    return { value: value * (1 + pct / 100), pct };
  }

  async function loadCoins(limit = 10) {
    // Dummy mode returns simulated data to avoid API calls
    if (DUMMY_MODE) {
      const fallback = getFallbackIcon();
      return baseCoins.slice(0, limit).map(c => {
        const drift = randomDrift(c.price, 2.5);
        const price = Math.max(0.0001, drift.value);
        const changePercent24h = parseFloat((drift.pct).toFixed(2));
        const direction = changePercent24h < 0 ? 'down' : 'up';
        return {
          symbol: c.symbol,
          name: c.name,
          price,
          changePercent24h,
          direction,
          imageUrl: fallback
        };
      });
    }
    // Live mode (unused while DUMMY_MODE=true)
    try {
      const res = await fetch('http://localhost:4271/api/crypto/top-volume?limit=' + limit);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (e) {
      console.warn('Ticker fetch error', e);
      return [];
    }
  }

  function buildOverlay() {
    if (rootEl) return rootEl;
    rootEl = document.createElement('div');
    rootEl.id = 'crypto-ticker-overlay';
    rootEl.style.all = 'initial';
    rootEl.style.position = 'fixed';
    rootEl.style.top = '50%';
    rootEl.style.right = '12px';
    rootEl.style.transform = 'translateY(-50%)';
    rootEl.style.zIndex = '2147483647';

    const shadow = rootEl.attachShadow({ mode: 'open' });
    const container = document.createElement('div');
    container.className = 'panel';
    const style = document.createElement('style');
    style.textContent = `
      :host { all: initial; }
      .panel { width: 320px; background: #0f0f16; border: 1px solid #2c2f3a; border-radius: 10px; box-shadow: 0 6px 20px rgba(0,0,0,0.45); overflow: hidden; color: #e6e8eb; font-family: system-ui, Arial, sans-serif; }
      .header { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; background: #101218; }
      .title { font-size: 13px; font-weight: 600; color: #cbd0d6; }
      .actions { display: flex; align-items: center; gap: 6px; }
      .btn { cursor: pointer; border: 1px solid #3a3d48; background: #2c2f3a; color: #fff; border-radius: 6px; font-size: 12px; padding: 4px 8px; }
      .btn:hover { background: #3a3d48; }
      .strip { display: flex; gap: 14px; align-items: center; white-space: nowrap; overflow-x: hidden; padding: 8px 10px; }
      .item { display: inline-flex; align-items: center; gap: 8px; }
      .item img { width: 18px; height: 18px; border-radius: 50%; }
      .sym { color: #cbd0d6; font-weight: 600; }
      .price { color: #ffffff; }
      .chg.up { color: #2ecc71; }
      .chg.down { color: #e74c3c; }
    `;

    const header = document.createElement('div');
    header.className = 'header';
    header.innerHTML = `<span class="title">Crypto Ticker</span><div class="actions"><button class="btn" id="collapse">Hide</button></div>`;

    const strip = document.createElement('div');
    strip.className = 'strip';
    strip.id = 'strip';

    container.appendChild(header);
    container.appendChild(strip);
    shadow.appendChild(style);
    shadow.appendChild(container);

    // Collapse button
    shadow.getElementById('collapse').addEventListener('click', hideOverlay);

    document.body.appendChild(rootEl);
    return rootEl;
  }

  function renderStrip(coins) {
    const strip = rootEl.shadowRoot.getElementById('strip');
    const fallback = getFallbackIcon();
    const html = coins.map(c => {
      const img = c.imageUrl || fallback;
      const price = typeof c.price === 'number' ? c.price.toFixed(2) : c.price;
      const pct = typeof c.changePercent24h === 'number' ? c.changePercent24h.toFixed(2) : c.changePercent24h;
      const dir = c.direction === 'down' ? 'down' : 'up';
      const arrow = dir === 'down' ? '▼' : '▲';
      return `<div class="item"><img src="${img}" alt="${c.name || c.symbol}"><span class="sym">${c.symbol}</span><span class="price">$${price}</span><span class="chg ${dir}">${arrow} ${pct}%</span></div>`;
    }).join('');
    strip.innerHTML = html || '<span>No data</span>';
  }

  function startAutoScroll() {
    stopAutoScroll();
    const strip = rootEl.shadowRoot.getElementById('strip');
    let pos = 0; const speed = 1;
    autoScrollTimer = setInterval(() => {
      strip.scrollLeft = pos; pos += speed;
      const max = strip.scrollWidth - strip.clientWidth;
      if (pos > max + 40) pos = 0;
    }, 20);
  }

  function stopAutoScroll() {
    if (autoScrollTimer) { clearInterval(autoScrollTimer); autoScrollTimer = null; }
  }

  function startRefresh() {
    stopRefresh();
    refreshTimer = setInterval(async () => {
      const coins = await loadCoins(10);
      renderStrip(coins);
    }, 60000);
  }

  function stopRefresh() {
    if (refreshTimer) { clearInterval(refreshTimer); refreshTimer = null; }
  }

  async function showOverlay() {
    const el = buildOverlay();
    el.style.display = 'block';
    const coins = await loadCoins(10);
    renderStrip(coins);
    startAutoScroll();
    startRefresh();
  }

  function hideOverlay() {
    stopAutoScroll();
    stopRefresh();
    if (rootEl) rootEl.style.display = 'none';
  }

  // Listen for background alarms to toggle overlay
  try {
    chrome.runtime.onMessage.addListener((msg) => {
      if (!msg || !msg.type) return;
      if (msg.type === 'SHOW_TICKER') showOverlay();
      if (msg.type === 'HIDE_TICKER') hideOverlay();
      if (msg.type === 'TOGGLE_TICKER') {
        if (rootEl && rootEl.style.display !== 'none') {
          hideOverlay();
        } else {
          showOverlay();
        }
      }
    });
  } catch { }
})();
