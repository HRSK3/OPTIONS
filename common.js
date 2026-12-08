// ==================== UNIVERSAL LIVE CLOUDFLARE DATA STREAM ====================
async function fetchGlobalLiveData() {
  const raw = localStorage.getItem(STORAGE_AUTH);
  if (!raw) return updateGlobalSyncPill('lock', 'Guest Mode');

  const creds = JSON.parse(raw);
  if (!creds.unlocked || !creds.proxy) return updateGlobalSyncPill('lock', 'Locked (Login)');

  const stockSymbols = stockUniverse.map(s => s.symbol);
  const indexSymbols = Object.values(INDICES_DATABASE).map(i => i.symbol);
  const allSymbols = [...stockSymbols, ...indexSymbols].join(',');

  const endpoint = `${creds.proxy.replace(/\/$/, '')}/quotes?symbols=${encodeURIComponent(allSymbols)}`;
  const headers = {};
  if (creds.workerKey) {
    headers['X-Worker-Key'] = creds.workerKey;
    headers['Authorization'] = `Bearer ${creds.workerKey}`;
  }

  try {
    const res = await fetch(endpoint, { method: 'GET', headers });
    if (res.ok) {
      const json = await res.json();
      if (json.d && Array.isArray(json.d)) {
        json.d.forEach(quote => {
          // Update Indices
          const matchedIndexKey = Object.keys(INDICES_DATABASE).find(k => INDICES_DATABASE[k].symbol === quote.n);
          if (matchedIndexKey && quote.v) {
            INDICES_DATABASE[matchedIndexKey].spot = quote.v.lp;
            INDICES_DATABASE[matchedIndexKey].chp = quote.v.chp;
            INDICES_DATABASE[matchedIndexKey].chg = `${quote.v.chp >= 0 ? '+' : ''}${quote.v.ch.toFixed(2)} (${quote.v.chp.toFixed(2)}%)`;
          }

          // Update Stocks
          const matchedStock = stockUniverse.find(s => s.symbol === quote.n);
          if (matchedStock && quote.v) {
            matchedStock.stockLtp = quote.v.lp;
            matchedStock.chg5m = +(quote.v.chp).toFixed(2);
            matchedStock.box1 = matchedStock.optType === 'CE' 
              ? matchedStock.stockLtp > matchedStock.high15m 
              : matchedStock.stockLtp < matchedStock.low15m;
          }
        });

        updateGlobalSyncPill('live', '● Live FYERS');

        if (typeof renderIndexDashboard === 'function') renderIndexDashboard();
        if (typeof renderTopMovers === 'function') renderTopMovers();
        if (typeof renderSignals === 'function') renderSignals();
        if (typeof renderDashboard === 'function') renderDashboard();
      }
    } else {
      updateGlobalSyncPill('lock', 'Worker Error');
    }
  } catch (err) {
    updateGlobalSyncPill('lock', 'Proxy Offline');
  }
}
