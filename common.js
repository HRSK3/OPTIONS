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
let isFetchingLiveData = false;
let consecutiveAuthErrors = 0;

// 1. Stock Watchlist for Top 3 Movers & Signals
let stockUniverse = [
  { sym: 'SBIN', chg5m: 0.0, stockLtp: 848.80, high15m: 849.00, low15m: 841.50, strike: 850, optType: 'CE', optLtp: 20.45, optHigh15m: 21.00, optSl: 17.20, optEntry: 20.45, optTp: 26.95, box1: false, box2: false },
  { sym: 'RELIANCE', chg5m: 0.0, stockLtp: 1339.00, high15m: 1342.50, low15m: 1326.00, strike: 1350, optType: 'CE', optLtp: 32.50, optHigh15m: 34.00, optSl: 28.00, optEntry: 32.50, optTp: 41.50, box1: false, box2: false },
  { sym: 'TATASTEEL', chg5m: 0.0, stockLtp: 148.50, high15m: 149.20, low15m: 146.00, strike: 150, optType: 'CE', optLtp: 4.80, optHigh15m: 5.10, optSl: 4.00, optEntry: 4.80, optTp: 6.40, box1: false, box2: false },
  { sym: 'BHARTIARTL', chg5m: 0.0, stockLtp: 1560.00, high15m: 1568.00, low15m: 1550.00, strike: 1580, optType: 'CE', optLtp: 38.00, optHigh15m: 40.00, optSl: 33.00, optEntry: 38.00, optTp: 48.00, box1: false, box2: false },
  { sym: 'INFY', chg5m: 0.0, stockLtp: 1836.50, high15m: 1870.00, low15m: 1838.00, strike: 1820, optType: 'PE', optLtp: 28.20, optHigh15m: 30.00, optSl: 24.00, optEntry: 28.20, optTp: 36.60, box1: false, box2: false },
  { sym: 'HDFCBANK', chg5m: 0.0, stockLtp: 1785.00, high15m: 1805.00, low15m: 1782.00, strike: 1760, optType: 'PE', optLtp: 22.10, optHigh15m: 24.50, optSl: 18.50, optEntry: 22.10, optTp: 29.30, box1: false, box2: false },
  { sym: 'WIPRO', chg5m: 0.0, stockLtp: 542.00, high15m: 554.00, low15m: 541.00, strike: 535, optType: 'PE', optLtp: 12.80, optHigh15m: 13.50, optSl: 10.80, optEntry: 12.80, optTp: 16.80, box1: false, box2: false },
  { sym: 'ICICIBANK', chg5m: 0.0, stockLtp: 1245.00, high15m: 1260.00, low15m: 1242.00, strike: 1230, optType: 'PE', optLtp: 18.50, optHigh15m: 20.00, optSl: 15.50, optEntry: 18.50, optTp: 24.50, box1: false, box2: false },
  { sym: 'TCS', chg5m: 0.0, stockLtp: 4200.00, high15m: 4230.00, low15m: 4180.00, strike: 4250, optType: 'CE', optLtp: 45.00, optHigh15m: 50.00, optSl: 38.00, optEntry: 45.00, optTp: 59.00, box1: false, box2: false }
];

// 2. Indices Database
const INDICES_DATABASE = {
  NIFTY: { spot: 26000.00, chg: '+0.00%', chp: 0.0, strikeStep: 50, lotSize: 25, ltp: 125.00 },
  SENSEX: { spot: 85200.00, chg: '+0.00%', chp: 0.0, strikeStep: 100, lotSize: 10, ltp: 290.00 },
  BANKNIFTY: { spot: 54500.00, chg: '+0.00%', chp: 0.0, strikeStep: 100, lotSize: 15, ltp: 260.00 },
  FINNIFTY: { spot: 25100.00, chg: '+0.00%', chp: 0.0, strikeStep: 50, lotSize: 25, ltp: 95.00 }
};

// ==================== LIVE FETCH ENGINE MATCHING YOUR WORKER ====================
async function fetchGlobalLiveData() {
  if (isFetchingLiveData) return;

  const raw = localStorage.getItem(STORAGE_AUTH);
  if (!raw) return updateGlobalSyncPill('lock', 'Guest Mode');

  const creds = JSON.parse(raw);
  if (!creds.unlocked || !creds.proxy) return updateGlobalSyncPill('lock', 'Locked (Login)');

  isFetchingLiveData = true;

  const stockKeys = stockUniverse.map(s => s.sym);
  const indexKeys = ['NIFTY', 'SENSEX'];
  const allSymbols = [...stockKeys, ...indexKeys].join(',');

  const endpoint = `${creds.proxy.replace(/\/$/, '')}/q?s=${encodeURIComponent(allSymbols)}`;
  const headers = {
    'x-owner-key': creds.workerKey || ''
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(endpoint, { method: 'GET', headers, signal: controller.signal });
    clearTimeout(timeoutId);
    
    if (res.ok) {
      const json = await res.json();

      if (json.ok && json.q && Object.keys(json.q).length > 0) {
        consecutiveAuthErrors = 0;
        const quotes = json.q;

        // 1. Update Benchmark Indices (NIFTY & SENSEX)
        if (quotes.NIFTY && quotes.NIFTY.c) {
          const q = quotes.NIFTY;
          const open = q.o || q.c;
          const pct = open > 0 ? (((q.c - open) / open) * 100) : 0;
          INDICES_DATABASE.NIFTY.spot = q.c;
          INDICES_DATABASE.NIFTY.chp = +pct.toFixed(2);
          INDICES_DATABASE.NIFTY.chg = `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;
        }

        if (quotes.SENSEX && quotes.SENSEX.c) {
          const q = quotes.SENSEX;
          const open = q.o || q.c;
          const pct = open > 0 ? (((q.c - open) / open) * 100) : 0;
          INDICES_DATABASE.SENSEX.spot = q.c;
          INDICES_DATABASE.SENSEX.chp = +pct.toFixed(2);
          INDICES_DATABASE.SENSEX.chg = `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;
        }

        // 2. Update Stock Watchlist
        stockUniverse.forEach(s => {
          if (quotes[s.sym] && quotes[s.sym].c) {
            const q = quotes[s.sym];
            const open = q.o || q.c;
            const pct = open > 0 ? (((q.c - open) / open) * 100) : 0;
            s.stockLtp = q.c;
            s.chg5m = +pct.toFixed(2);
            s.box1 = s.optType === 'CE' ? s.stockLtp > s.high15m : s.stockLtp < s.low15m;
          }
        });

        updateGlobalSyncPill('live', '● Live FYERS');

        if (typeof renderIndexDashboard === 'function') renderIndexDashboard();
        if (typeof renderTopMovers === 'function') renderTopMovers();
        if (typeof renderSignals === 'function') renderSignals();
        if (typeof renderDashboard === 'function') renderDashboard();
      } else if (json.error === 'fyers_auth') {
        consecutiveAuthErrors++;
        if (consecutiveAuthErrors >= 3) {
          updateGlobalSyncPill('lock', 'Token Expired (Visit /login)');
        }
      }
    } else if (res.status === 401) {
      updateGlobalSyncPill('lock', 'Invalid Owner Key');
    } else {
      updateGlobalSyncPill('lock', `Worker Error (${res.status})`);
    }
  } catch (err) {
    clearTimeout(timeoutId);
    updateGlobalSyncPill('lock', err.name === 'AbortError' ? 'Worker Timeout' : 'Bridge Offline');
  } finally {
    isFetchingLiveData = false;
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

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

window.addEventListener('DOMContentLoaded', () => {
  loadSavedTheme();
  initAuthState();
  tickClock();
  setInterval(tickClock, 1000);

  // Poll live quotes every 6 seconds
  fetchGlobalLiveData();
  setInterval(fetchGlobalLiveData, 6000);
});
