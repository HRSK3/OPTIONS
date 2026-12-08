// ==================== GLOBAL CONFIG & DATA ====================
const INITIAL_CAPITAL = 30000;
const MAX_DAY_TRADES = 2;
const RISK_PER_TRADE = 1000;
const TARGET_PER_TRADE = 2000;
const STORAGE_TRADES = 'hrithik_orb_trades_v4';
const STORAGE_AUTH = 'hrithik_fyers_auth_v4';
const STORAGE_THEME = 'hrithik_active_theme_v4';
const STORAGE_OWNER_PASS = 'hrithik_owner_passkey_v4';
const DEFAULT_PASS = 'admin123';

let isOwnerUnlocked = false;

// 1. Stock Universe for Movers & Signals (F&O Watchlist)
let stockUniverse = [
  { sym: 'SBIN', symbol: 'NSE:SBIN-EQ', chg5m: 0.0, stockLtp: 848.80, high15m: 849.00, low15m: 841.50, strike: 850, optType: 'CE', optLtp: 20.45, optHigh15m: 21.00, optSl: 17.20, optEntry: 20.45, optTp: 26.95, box1: false, box2: false },
  { sym: 'RELIANCE', symbol: 'NSE:RELIANCE-EQ', chg5m: 0.0, stockLtp: 1339.00, high15m: 1342.50, low15m: 1326.00, strike: 1350, optType: 'CE', optLtp: 32.50, optHigh15m: 34.00, optSl: 28.00, optEntry: 32.50, optTp: 41.50, box1: false, box2: false },
  { sym: 'TATASTEEL', symbol: 'NSE:TATASTEEL-EQ', chg5m: 0.0, stockLtp: 148.50, high15m: 149.20, low15m: 146.00, strike: 150, optType: 'CE', optLtp: 4.80, optHigh15m: 5.10, optSl: 4.00, optEntry: 4.80, optTp: 6.40, box1: false, box2: false },
  { sym: 'BHARTIARTL', symbol: 'NSE:BHARTIARTL-EQ', chg5m: 0.0, stockLtp: 1560.00, high15m: 1568.00, low15m: 1550.00, strike: 1580, optType: 'CE', optLtp: 38.00, optHigh15m: 40.00, optSl: 33.00, optEntry: 38.00, optTp: 48.00, box1: false, box2: false },
  { sym: 'INFY', symbol: 'NSE:INFY-EQ', chg5m: 0.0, stockLtp: 1836.50, high15m: 1870.00, low15m: 1838.00, strike: 1820, optType: 'PE', optLtp: 28.20, optHigh15m: 30.00, optSl: 24.00, optEntry: 28.20, optTp: 36.60, box1: false, box2: false },
  { sym: 'HDFCBANK', symbol: 'NSE:HDFCBANK-EQ', chg5m: 0.0, stockLtp: 1785.00, high15m: 1805.00, low15m: 1782.00, strike: 1760, optType: 'PE', optLtp: 22.10, optHigh15m: 24.50, optSl: 18.50, optEntry: 22.10, optTp: 29.30, box1: false, box2: false },
  { sym: 'WIPRO', symbol: 'NSE:WIPRO-EQ', chg5m: 0.0, stockLtp: 542.00, high15m: 554.00, low15m: 541.00, strike: 535, optType: 'PE', optLtp: 12.80, optHigh15m: 13.50, optSl: 10.80, optEntry: 12.80, optTp: 16.80, box1: false, box2: false },
  { sym: 'ICICIBANK', symbol: 'NSE:ICICIBANK-EQ', chg5m: 0.0, stockLtp: 1245.00, high15m: 1260.00, low15m: 1242.00, strike: 1230, optType: 'PE', optLtp: 18.50, optHigh15m: 20.00, optSl: 15.50, optEntry: 18.50, optTp: 24.50, box1: false, box2: false },
  { sym: 'TCS', symbol: 'NSE:TCS-EQ', chg5m: 0.0, stockLtp: 4200.00, high15m: 4230.00, low15m: 4180.00, strike: 4250, optType: 'CE', optLtp: 45.00, optHigh15m: 50.00, optSl: 38.00, optEntry: 45.00, optTp: 59.00, box1: false, box2: false }
];

// 2. Indices Database
const INDICES_DATABASE = {
  NIFTY: { symbol: 'NSE:NIFTY50-INDEX', spot: 26000.00, chg: '+0.00%', chp: 0.0, strikeStep: 50, lotSize: 25, ltp: 125.00 },
  BANKNIFTY: { symbol: 'NSE:NIFTYBANK-INDEX', spot: 54500.00, chg: '+0.00%', chp: 0.0, strikeStep: 100, lotSize: 15, ltp: 260.00 },
  SENSEX: { symbol: 'BSE:SENSEX-INDEX', spot: 85200.00, chg: '+0.00%', chp: 0.0, strikeStep: 100, lotSize: 10, ltp: 290.00 },
  FINNIFTY: { symbol: 'NSE:FINNIFTY-INDEX', spot: 25100.00, chg: '+0.00%', chp: 0.0, strikeStep: 50, lotSize: 25, ltp: 95.00 }
};

// ==================== UNIVERSAL LIVE FYERS DATA STREAM ====================
async function fetchGlobalLiveData() {
  const raw = localStorage.getItem(STORAGE_AUTH);
  if (!raw) return updateGlobalSyncPill('lock', 'Guest Mode');

  const creds = JSON.parse(raw);
  if (!creds.unlocked) return updateGlobalSyncPill('lock', 'Locked (Login)');

  // Build combined list of symbols (Stocks + Benchmark Indices)
  const stockSymbols = stockUniverse.map(s => s.symbol);
  const indexSymbols = Object.values(INDICES_DATABASE).map(i => i.symbol);
  const allSymbols = [...stockSymbols, ...indexSymbols].join(',');

  let endpoint = '';
  const headers = {};

  if (creds.proxy) {
    endpoint = `${creds.proxy.replace(/\/$/, '')}/quotes?symbols=${encodeURIComponent(allSymbols)}`;
    if (creds.workerKey) headers['X-Worker-Key'] = creds.workerKey;
  } else {
    endpoint = `https://api-t1.fyers.in/data/quotes?symbols=${encodeURIComponent(allSymbols)}`;
  }

  if (creds.token && creds.appId) {
    headers['Authorization'] = `${creds.appId}:${creds.token}`;
  }

  try {
    const res = await fetch(endpoint, { method: 'GET', headers });
    if (res.ok) {
      const json = await res.json();
      if (json.d && Array.isArray(json.d)) {
        json.d.forEach(quote => {
          // 1. Update Index if matched
          const matchedIndexKey = Object.keys(INDICES_DATABASE).find(k => INDICES_DATABASE[k].symbol === quote.n);
          if (matchedIndexKey && quote.v) {
            INDICES_DATABASE[matchedIndexKey].spot = quote.v.lp;
            INDICES_DATABASE[matchedIndexKey].chp = quote.v.chp;
            INDICES_DATABASE[matchedIndexKey].chg = `${quote.v.chp >= 0 ? '+' : ''}${quote.v.ch.toFixed(2)} (${quote.v.chp.toFixed(2)}%)`;
          }

          // 2. Update Stock if matched
          const matchedStock = stockUniverse.find(s => s.symbol === quote.n);
          if (matchedStock && quote.v) {
            matchedStock.stockLtp = quote.v.lp;
            matchedStock.chg5m = +(quote.v.chp).toFixed(2);
            // ORB Box 1 Verification
            matchedStock.box1 = matchedStock.optType === 'CE' 
              ? matchedStock.stockLtp > matchedStock.high15m 
              : matchedStock.stockLtp < matchedStock.low15m;
          }
        });

        updateGlobalSyncPill('live', '● Live FYERS');

        // Broadcast update to whatever page is currently open
        if (typeof renderIndexDashboard === 'function') renderIndexDashboard();
        if (typeof renderTopMovers === 'function') renderTopMovers();
        if (typeof renderSignals === 'function') renderSignals();
        if (typeof renderDashboard === 'function') renderDashboard();
      }
    } else {
      updateGlobalSyncPill('lock', 'Token Invalid');
    }
  } catch (err) {
    updateGlobalSyncPill('lock', 'Sync Error');
  }
}

function updateGlobalSyncPill(state, text) {
  const pill = document.getElementById('liveSyncStatus') || document.getElementById('quickAuthStatus');
  if (pill) {
    pill.textContent = text;
    pill.className = `pill ${state}`;
  }
}

// ==================== THEME MANAGEMENT ====================
function setTheme(themeKey, themeLabel) {
  document.documentElement.setAttribute('data-theme', themeKey);
  localStorage.setItem(STORAGE_THEME, JSON.stringify({ key: themeKey, label: themeLabel }));
  const el = document.getElementById('currentThemeName');
  if (el) el.textContent = themeLabel;
  document.querySelectorAll('.theme-opt').forEach(btn => {
    btn.classList.toggle('active', btn.textContent.includes(themeLabel));
  });
  const d = document.getElementById('themeDropdown');
  if (d) d.classList.remove('open');
}

function loadSavedTheme() {
  try {
    const raw = localStorage.getItem(STORAGE_THEME);
    if (raw) {
      const t = JSON.parse(raw);
      setTheme(t.key, t.label);
    }
  } catch(e) {}
}

function toggleThemeMenu(e) {
  if (e) e.stopPropagation();
  const d = document.getElementById('themeDropdown');
  if (d) d.classList.toggle('open');
}
window.addEventListener('click', () => {
  const d = document.getElementById('themeDropdown');
  if (d) d.classList.remove('open');
});

// ==================== CLOCK & TRADES ====================
function tickClock() {
  const c = document.getElementById('clock');
  if (!c) return;
  const now = new Date();
  const ist = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  c.textContent = ist.toLocaleTimeString('en-IN', { hour12: false });
}

function getStoredTrades() {
  try {
    const raw = localStorage.getItem(STORAGE_TRADES);
    return raw ? JSON.parse(raw) : [];
  } catch(e) { return []; }
}

function saveStoredTrades(trades) {
  try { localStorage.setItem(STORAGE_TRADES, JSON.stringify(trades)); } catch(e) {}
}

function initAuthState() {
  try {
    const raw = localStorage.getItem(STORAGE_AUTH);
    if (raw) {
      const creds = JSON.parse(raw);
      if (creds.unlocked) isOwnerUnlocked = true;
      if (creds.name) {
        const titleEl = document.getElementById('brandTitle');
        if (titleEl) titleEl.textContent = `${creds.name.toUpperCase()} TERMINAL`;
      }
    }
  } catch(e) {}
}

// Service Worker Registration for PWA
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Global Startup
window.addEventListener('DOMContentLoaded', () => {
  loadSavedTheme();
  initAuthState();
  tickClock();
  setInterval(tickClock, 1000);

  // Poll FYERS Live Quotes every 5 seconds across all pages
  fetchGlobalLiveData();
  setInterval(fetchGlobalLiveData, 5000);
});
