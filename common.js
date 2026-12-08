// Shared Config & Constants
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

// Shared stock universe
let stockUniverse = [
  { sym: 'SBIN', chg5m: 2.85, stockLtp: 848.80, high15m: 849.00, low15m: 841.50, strike: 850, optType: 'CE', optLtp: 20.45, optHigh15m: 21.00, optSl: 17.20, optEntry: 20.45, optTp: 26.95, box1: true, box2: true },
  { sym: 'RELIANCE', chg5m: 2.30, stockLtp: 1339.00, high15m: 1342.50, low15m: 1326.00, strike: 1350, optType: 'CE', optLtp: 32.50, optHigh15m: 34.00, optSl: 28.00, optEntry: 32.50, optTp: 41.50, box1: true, box2: false },
  { sym: 'TATASTEEL', chg5m: 2.10, stockLtp: 148.50, high15m: 149.20, low15m: 146.00, strike: 150, optType: 'CE', optLtp: 4.80, optHigh15m: 5.10, optSl: 4.00, optEntry: 4.80, optTp: 6.40, box1: false, box2: false },
  { sym: 'BHARTIARTL', chg5m: 1.45, stockLtp: 1560.00, high15m: 1568.00, low15m: 1550.00, strike: 1580, optType: 'CE', optLtp: 38.00, optHigh15m: 40.00, optSl: 33.00, optEntry: 38.00, optTp: 48.00, box1: false, box2: false },
  { sym: 'INFY', chg5m: -2.75, stockLtp: 1836.50, high15m: 1870.00, low15m: 1838.00, strike: 1820, optType: 'PE', optLtp: 28.20, optHigh15m: 30.00, optSl: 24.00, optEntry: 28.20, optTp: 36.60, box1: true, box2: true },
  { sym: 'HDFCBANK', chg5m: -2.25, stockLtp: 1785.00, high15m: 1805.00, low15m: 1782.00, strike: 1760, optType: 'PE', optLtp: 22.10, optHigh15m: 24.50, optSl: 18.50, optEntry: 22.10, optTp: 29.30, box1: false, box2: false },
  { sym: 'WIPRO', chg5m: -2.15, stockLtp: 542.00, high15m: 554.00, low15m: 541.00, strike: 535, optType: 'PE', optLtp: 12.80, optHigh15m: 13.50, optSl: 10.80, optEntry: 12.80, optTp: 16.80, box1: true, box2: false },
  { sym: 'ICICIBANK', chg5m: -1.30, stockLtp: 1245.00, high15m: 1260.00, low15m: 1242.00, strike: 1230, optType: 'PE', optLtp: 18.50, optHigh15m: 20.00, optSl: 15.50, optEntry: 18.50, optTp: 24.50, box1: false, box2: false }
];

// Theme Switcher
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

// Clock
function tickClock() {
  const c = document.getElementById('clock');
  if (!c) return;
  const now = new Date();
  const ist = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  c.textContent = ist.toLocaleTimeString('en-IN', { hour12: false });
}

// Stored Trades
function getStoredTrades() {
  try {
    const raw = localStorage.getItem(STORAGE_TRADES);
    return raw ? JSON.parse(raw) : [
      { id: 1, sym: 'SBIN 850 CE', type: 'CE', entryPx: 20.45, exitPx: 26.95, entryTime: '09:35 AM', exitTime: '10:45 AM', slPx: 17.20, tpPx: 26.95, status: 'TARGET HIT (+2.0R)', pnl: 2000, isOpen: false }
    ];
  } catch(e) { return []; }
}
function saveStoredTrades(trades) {
  try { localStorage.setItem(STORAGE_TRADES, JSON.stringify(trades)); } catch(e) {}
}

// Auth State Check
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

window.addEventListener('DOMContentLoaded', () => {
  loadSavedTheme();
  initAuthState();
  tickClock();
  setInterval(tickClock, 1000);
});
