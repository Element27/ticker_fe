// Render live ticker data using standardized API fields
(function () {
  // Use explicit server base; extension pages have chrome-extension:// origins.
  const API_URL = 'http://localhost:4271';
  const scrollEl = document.querySelector('.scroll_container ._scroll');

  async function fetchTopVolumeCoins(limit = 20) {
    try {
      const res = await fetch(`${API_URL}/api/crypto/top-volume?limit=${limit}`);
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (e) {
      console.error('Ticker fetch error:', e);
      return [];
    }
  }

  function renderTicker(coins) {
    if (!scrollEl) return;
    if (!coins || coins.length === 0) {
      scrollEl.innerHTML = '<span>No data</span>';
      return;
    }

    const html = coins.map(coin => {
      const imageUrl = coin.imageUrl || '/icons/g111.png';
      const price = typeof coin.price === 'number' ? coin.price.toFixed(2) : coin.price;
      const pct = typeof coin.changePercent24h === 'number' ? coin.changePercent24h.toFixed(2) : coin.changePercent24h;
      const dirClass = coin.direction === 'down' ? 'down' : 'up';
      const arrow = coin.direction === 'down' ? '▼' : '▲';
      return `
        <div class="ticker-item">
          <img src="${imageUrl}" alt="${coin.name || coin.symbol}" />
          <span class="ticker-symbol">${coin.symbol}</span>
          <span class="ticker-price">$${price}</span>
          <span class="ticker-change ${dirClass}">${arrow} ${pct}%</span>
        </div>
      `;
    }).join('');

    scrollEl.innerHTML = html;
  }

  function startAutoScroll() {
    if (!scrollEl) return;
    let pos = 0;
    const speed = 1; // px per step
    setInterval(() => {
      scrollEl.scrollLeft = pos;
      pos += speed;
      const max = scrollEl.scrollWidth - scrollEl.clientWidth;
      if (pos > max + 40) pos = 0; // small buffer before reset
    }, 20);
  }

  async function init() {
    const coins = await fetchTopVolumeCoins(20);
    renderTicker(coins);
    startAutoScroll();

    // Optionally refresh data every minute to keep "live"
    setInterval(async () => {
      const updated = await fetchTopVolumeCoins(20);
      renderTicker(updated);
    }, 60_000);
  }

  document.addEventListener('DOMContentLoaded', init);
})();