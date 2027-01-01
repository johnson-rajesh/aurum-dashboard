import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  isAfter,
  addMonths,
  subMonths,
  subDays,
  startOfDay,
} from 'date-fns';
import {
  RefreshCw,
  Sun,
  Moon,
  TrendingUp,
  TrendingDown,
  Globe,
  Clock,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Star,
  Bell,
  Search,
  Info,
  X,
  ArrowLeftRight,
  Maximize2,
  Keyboard,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Coins,
  BarChart3,
  Activity,
  Trash2,
  Plus,
} from 'lucide-react';

// ============================================================================
// CONSTANTS & MARKET CONFIGURATION
// ============================================================================
const TROY_OUNCE_TO_GRAMS = 31.1034768;

const STORAGE_KEYS = {
  THEME: 'aurum_theme_v2',
  CURRENCY: 'aurum_currency_v2',
  GOLD_UNIT: 'aurum_gold_unit_v2',
  WATCHLIST: 'aurum_watchlist_v2',
  ALERTS: 'aurum_alerts_v2',
};

// Exchange timezone and trading session configuration (local exchange minutes from midnight)
const EXCHANGE_CONFIG = {
  COMEX: { tz: 'America/New_York', is24x5: true, name: 'COMEX / CME' },
  NYMEX: { tz: 'America/New_York', is24x5: true, name: 'NYMEX / CME' },
  ICE: { tz: 'Europe/London', is24x5: true, name: 'ICE Futures' },
  FX: { tz: 'UTC', is24x5: true, name: 'Global FX' },
  US: { tz: 'America/New_York', open: 570, close: 960, pre: 240, after: 1200, name: 'NASDAQ / NYSE' },
  IN: { tz: 'Asia/Kolkata', open: 555, close: 930, pre: 540, after: 960, name: 'NSE / BSE' },
  CN: { tz: 'Asia/Shanghai', open: 570, close: 900, pre: 555, after: 930, name: 'SSE' },
  TW: { tz: 'Asia/Taipei', open: 540, close: 810, pre: 510, after: 840, name: 'TWSE' },
  KR: { tz: 'Asia/Seoul', open: 540, close: 930, pre: 510, after: 960, name: 'KRX' },
  HK: { tz: 'Asia/Hong_Kong', open: 570, close: 960, pre: 540, after: 990, name: 'HKEX' },
};

// Key exchange holidays (YYYY-MM-DD)
const MARKET_HOLIDAYS = {
  '2026-12-25': 'Christmas Day',
  '2027-01-01': "New Year's Day",
  '2027-01-18': 'MLK Jr. Day (US)',
  '2027-01-26': 'Republic Day (India)',
  '2027-02-15': "Presidents' Day (US)",
  '2027-03-26': 'Good Friday',
  '2027-05-31': 'Memorial Day (US)',
  '2027-07-05': 'Independence Day Observed (US)',
  '2027-08-15': 'Independence Day (India)',
  '2027-10-02': 'Gandhi Jayanti (India)',
  '2027-12-25': 'Christmas Day',
};

// Seeded Jan 2027 indicative baseline instruments
const INITIAL_INSTRUMENTS = [
  {
    id: 'COMEX_GOLD',
    symbol: 'GC=F',
    shortName: 'COMEX Gold',
    name: 'COMEX Gold Futures',
    category: 'COMMODITY',
    region: 'GLOBAL',
    exchange: 'COMEX',
    nativeCurrency: 'USD',
    unit: 'oz t',
    price: 3588.9,
    prevClose: 3533.6,
    open: 3541.2,
    high: 3602.4,
    low: 3530.8,
    volume: '184,210',
    decimals: 2,
    overview: true,
    ticker: true,
  },
  {
    id: 'WTI_CRUDE',
    symbol: 'CL=F',
    shortName: 'WTI Crude',
    name: 'WTI Crude Oil Futures',
    category: 'COMMODITY',
    region: 'GLOBAL',
    exchange: 'NYMEX',
    nativeCurrency: 'USD',
    unit: 'bbl',
    price: 80.64,
    prevClose: 76.36,
    open: 76.85,
    high: 81.12,
    low: 76.2,
    volume: '312,450',
    decimals: 2,
    overview: true,
    ticker: true,
  },
  {
    id: 'BRENT_CRUDE',
    symbol: 'BZ=F',
    shortName: 'Brent Crude',
    name: 'Brent Crude Oil Futures',
    category: 'COMMODITY',
    region: 'GLOBAL',
    exchange: 'ICE',
    nativeCurrency: 'USD',
    unit: 'bbl',
    price: 90.15,
    prevClose: 84.32,
    open: 84.9,
    high: 90.8,
    low: 84.15,
    volume: '248,900',
    decimals: 2,
    overview: false,
    ticker: true,
  },
  {
    id: 'USD_INR',
    symbol: 'USD/INR',
    shortName: 'USD/INR',
    name: 'US Dollar / Indian Rupee',
    category: 'FX',
    region: 'INDIA',
    exchange: 'FX',
    nativeCurrency: 'INR',
    unit: 'INR',
    price: 93.61,
    prevClose: 93.42,
    open: 93.45,
    high: 93.74,
    low: 93.38,
    volume: 'Interbank',
    decimals: 2,
    overview: true,
    ticker: true,
  },
  {
    id: 'NASDAQ',
    symbol: '^IXIC',
    shortName: 'NASDAQ',
    name: 'NASDAQ Composite',
    category: 'EQUITY',
    region: 'US',
    exchange: 'US',
    nativeCurrency: 'USD',
    unit: 'pts',
    price: 21482.35,
    prevClose: 21298.1,
    open: 21340.5,
    high: 21540.9,
    low: 21285.4,
    volume: '5.42B',
    decimals: 2,
    overview: true,
    ticker: true,
  },
  {
    id: 'SP500',
    symbol: '^GSPC',
    shortName: 'S&P 500',
    name: 'S&P 500 Index',
    category: 'EQUITY',
    region: 'US',
    exchange: 'US',
    nativeCurrency: 'USD',
    unit: 'pts',
    price: 6284.72,
    prevClose: 6249.15,
    open: 6255.4,
    high: 6298.2,
    low: 6241.8,
    volume: '3.89B',
    decimals: 2,
    overview: true,
    ticker: true,
  },
  {
    id: 'SENSEX',
    symbol: '^BSESN',
    shortName: 'BSE Sensex',
    name: 'BSE Sensex 30',
    category: 'EQUITY',
    region: 'INDIA',
    exchange: 'IN',
    nativeCurrency: 'INR',
    unit: 'pts',
    price: 84612.45,
    prevClose: 84190.2,
    open: 84310.0,
    high: 84795.6,
    low: 84120.3,
    volume: '142.8M',
    decimals: 2,
    overview: true,
    ticker: true,
  },
  {
    id: 'NIFTY50',
    symbol: '^NSEI',
    shortName: 'NIFTY 50',
    name: 'NSE NIFTY 50',
    category: 'EQUITY',
    region: 'INDIA',
    exchange: 'IN',
    nativeCurrency: 'INR',
    unit: 'pts',
    price: 25842.8,
    prevClose: 25710.45,
    open: 25748.9,
    high: 25896.1,
    low: 25695.0,
    volume: '286.4M',
    decimals: 2,
    overview: true,
    ticker: true,
  },
  {
    id: 'SSE',
    symbol: '000001.SS',
    shortName: 'SSE Composite',
    name: 'SSE Composite Index',
    category: 'EQUITY',
    region: 'CHINA',
    exchange: 'CN',
    nativeCurrency: 'CNY',
    unit: 'pts',
    price: 3482.18,
    prevClose: 3504.6,
    open: 3498.1,
    high: 3512.4,
    low: 3471.9,
    volume: '38.4B',
    decimals: 2,
    overview: true,
    ticker: true,
  },
  {
    id: 'TAIEX',
    symbol: '^TWII',
    shortName: 'TAIEX',
    name: 'Taiwan Weighted Index',
    category: 'EQUITY',
    region: 'TAIWAN',
    exchange: 'TW',
    nativeCurrency: 'TWD',
    unit: 'pts',
    price: 24185.64,
    prevClose: 23992.1,
    open: 24045.0,
    high: 24260.8,
    low: 23980.5,
    volume: '4.12B',
    decimals: 2,
    overview: true,
    ticker: true,
  },
  {
    id: 'KOSPI',
    symbol: '^KS11',
    shortName: 'KOSPI',
    name: 'KOSPI Composite Index',
    category: 'EQUITY',
    region: 'SOUTH_KOREA',
    exchange: 'KR',
    nativeCurrency: 'KRW',
    unit: 'pts',
    price: 2746.92,
    prevClose: 2761.4,
    open: 2758.2,
    high: 2769.5,
    low: 2738.1,
    volume: '518.2M',
    decimals: 2,
    overview: true,
    ticker: true,
  },
  {
    id: 'HANG_SENG',
    symbol: '^HSI',
    shortName: 'Hang Seng',
    name: 'Hang Seng Index',
    category: 'EQUITY',
    region: 'HONG_KONG',
    exchange: 'HK',
    nativeCurrency: 'HKD',
    unit: 'pts',
    price: 21348.55,
    prevClose: 21192.3,
    open: 21240.0,
    high: 21412.9,
    low: 21165.4,
    volume: '2.94B',
    decimals: 2,
    overview: true,
    ticker: true,
  },
];

// India Gold Market — Chennai Retail Bullion Baseline (Jan 1, 2027 Indicative)
const INDIA_GOLD_CHENNAI = {
  city: 'Chennai',
  k22: 11535,
  prevK22: 11550,
  k24: 12584,
  prevK24: 12600,
  note: 'Chennai Bullion Association Benchmark',
};

const REGION_META = {
  US: { label: 'United States', accent: '#38BDF8', exchange: 'US', flag: 'US' },
  INDIA: { label: 'India', accent: '#D4AF37', exchange: 'IN', flag: 'IN' },
  CHINA: { label: 'China', accent: '#F43F5E', exchange: 'CN', flag: 'CN' },
  TAIWAN: { label: 'Taiwan', accent: '#A855F7', exchange: 'TW', flag: 'TW' },
  SOUTH_KOREA: { label: 'South Korea', accent: '#10B981', exchange: 'KR', flag: 'KR' },
  HONG_KONG: { label: 'Hong Kong', accent: '#F59E0B', exchange: 'HK', flag: 'HK' },
};

// ============================================================================
// DETERMINISTIC TIME-SERIES & EXCHANGE STATUS HELPERS
// ============================================================================
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function seededRandom(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function getExchangeStatus(exchangeKey, now = new Date()) {
  const cfg = EXCHANGE_CONFIG[exchangeKey] || EXCHANGE_CONFIG.US;
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: cfg.tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);

    const year = parts.find((p) => p.type === 'year')?.value || '2027';
    const month = parts.find((p) => p.type === 'month')?.value || '01';
    const day = parts.find((p) => p.type === 'day')?.value || '01';
    const localDateKey = `${year}-${month}-${day}`;
    const weekday = parts.find((p) => p.type === 'weekday')?.value || 'Mon';
    const hour = parseInt(parts.find((p) => p.type === 'hour')?.value || '12', 10);
    const minute = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
    const mins = hour * 60 + minute;

    if (weekday === 'Sat' || weekday === 'Sun') {
      return { status: 'CLOSED', label: 'Closed (Weekend)', color: 'slate', countdown: 'Opens Mon' };
    }
    if (MARKET_HOLIDAYS[localDateKey] && (!cfg.is24x5 || localDateKey.endsWith('-01-01'))) {
      return { status: 'CLOSED', label: 'Closed (Holiday)', color: 'slate', countdown: 'Holiday' };
    }
    if (cfg.is24x5) {
      return { status: 'OPEN', label: 'Open 24/5', color: 'emerald', countdown: 'Active' };
    }
    if (mins >= cfg.open && mins < cfg.close) {
      const rem = cfg.close - mins;
      return {
        status: 'OPEN',
        label: 'Market Open',
        color: 'emerald',
        countdown: `Closes in ${Math.floor(rem / 60)}h ${rem % 60}m`,
      };
    }
    if (mins >= cfg.pre && mins < cfg.open) {
      const rem = cfg.open - mins;
      return {
        status: 'PRE-MARKET',
        label: 'Pre-Market',
        color: 'amber',
        countdown: `Opens in ${Math.floor(rem / 60)}h ${rem % 60}m`,
      };
    }
    if (mins >= cfg.close && mins < cfg.after) {
      return { status: 'AFTER-HOURS', label: 'After-Hours', color: 'sky', countdown: 'Extended' };
    }
    return { status: 'CLOSED', label: 'Closed', color: 'slate', countdown: 'Next Session' };
  } catch {
    return { status: 'CLOSED', label: 'Closed', color: 'slate', countdown: '—' };
  }
}

function generateSeries(id, basePrice, timeframe = '1M', customCount = null) {
  const counts = {
    '1D': 24,
    '1W': 21,
    '1M': 30,
    '3M': 45,
    '6M': 52,
    '1Y': 60,
    '5Y': 60,
    MAX: 72,
  };
  const count = customCount || counts[timeframe] || 30;
  const volMap = {
    '1D': 0.0028,
    '1W': 0.006,
    '1M': 0.011,
    '3M': 0.016,
    '6M': 0.022,
    '1Y': 0.028,
    '5Y': 0.045,
    MAX: 0.055,
  };
  const vol = volMap[timeframe] || 0.012;
  const baseSeed = hashString(`${id}_${timeframe}`);
  const points = [];
  let cursor = basePrice;

  // Walk backwards from current price so the last point matches current price cleanly
  const rawCloses = [basePrice];
  for (let i = 1; i < count; i += 1) {
    const r = seededRandom(baseSeed + i * 17) - 0.495;
    cursor = cursor / (1 + r * vol);
    rawCloses.unshift(cursor);
  }

  const now = new Date();
  for (let i = 0; i < count; i += 1) {
    const close = rawCloses[i];
    const open = i === 0 ? close * (1 - (seededRandom(baseSeed + 3) - 0.5) * vol * 0.4) : rawCloses[i - 1];
    const spread = Math.abs(close - open) + close * vol * 0.35;
    const high = Math.max(open, close) + spread * (0.3 + seededRandom(baseSeed + i * 31) * 0.5);
    const low = Math.min(open, close) - spread * (0.3 + seededRandom(baseSeed + i * 47) * 0.5);

    let label = '';
    if (timeframe === '1D') {
      const hr = (9 + Math.floor((i / count) * 14)) % 24;
      label = `${String(hr).padStart(2, '0')}:00`;
    } else if (timeframe === '1W' || timeframe === '1M') {
      label = format(subDays(now, count - 1 - i), 'MMM d');
    } else {
      const stepDays = timeframe === '5Y' || timeframe === 'MAX' ? 30 : timeframe === '1Y' ? 6 : 3;
      label = format(subDays(now, (count - 1 - i) * stepDays), timeframe === '5Y' || timeframe === 'MAX' ? 'MMM yy' : 'MMM d');
    }

    points.push({
      label,
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      range: [Number(low.toFixed(2)), Number(high.toFixed(2))],
    });
  }
  return points;
}

function getDateTradingStatus(dateObj) {
  const key = format(dateObj, 'yyyy-MM-dd');
  const day = dateObj.getDay();
  if (day === 0 || day === 6) {
    return { isTradingDay: false, reason: 'Weekend — Markets Closed' };
  }
  if (MARKET_HOLIDAYS[key]) {
    return { isTradingDay: false, reason: `Market Holiday (${MARKET_HOLIDAYS[key]})` };
  }
  return { isTradingDay: true, reason: 'Regular Trading Session' };
}

function getPreviousTradingDay(dateObj) {
  let d = subDays(dateObj, 1);
  for (let i = 0; i < 10; i += 1) {
    if (getDateTradingStatus(d).isTradingDay) return d;
    d = subDays(d, 1);
  }
  return d;
}

function getHistoricalSnapshotForDate(dateObj, usdInrRate) {
  const key = format(dateObj, 'yyyy-MM-dd');
  const seed = hashString(`HIST_${key}`);
  const daysAgo = Math.max(0, Math.round((startOfDay(new Date()) - startOfDay(dateObj)) / 86400000));
  const drift = Math.sin(daysAgo * 0.14) * 0.018;

  const makeAsset = (name, base, unit, currency, source, vol) => {
    const s = seed + hashString(name);
    const factor = 1 + drift + (seededRandom(s) - 0.5) * vol * 2;
    const close = Number((base * factor).toFixed(currency === 'INR' && base > 500 ? 0 : 2));
    const prevDelta = (seededRandom(s + 11) - 0.48) * vol;
    const prevClose = Number((close / (1 + prevDelta)).toFixed(currency === 'INR' && base > 500 ? 0 : 2));
    const open = Number((prevClose * (1 + (seededRandom(s + 23) - 0.5) * vol * 0.4)).toFixed(currency === 'INR' && base > 500 ? 0 : 2));
    const high = Number((Math.max(open, close) * (1 + seededRandom(s + 37) * vol * 0.45)).toFixed(currency === 'INR' && base > 500 ? 0 : 2));
    const low = Number((Math.min(open, close) * (1 - seededRandom(s + 53) * vol * 0.45)).toFixed(currency === 'INR' && base > 500 ? 0 : 2));
    const change = close - prevClose;
    const pct = (change / prevClose) * 100;
    return { name, open, high, low, close, prevClose, change, pct, unit, currency, source };
  };

  return [
    makeAsset('COMEX Gold (GC)', 3588.9, 'oz t', 'USD', 'COMEX Indicative Archive', 0.009),
    makeAsset('India Gold (Chennai) 22K', 11535, 'g', 'INR', 'Chennai Bullion Indicative', 0.007),
    makeAsset('India Gold (Chennai) 24K', 12584, 'g', 'INR', 'Chennai Bullion Indicative', 0.007),
    makeAsset('WTI Crude Oil', 80.64, 'bbl', 'USD', 'NYMEX Indicative Archive', 0.018),
    makeAsset('Brent Crude Oil', 90.15, 'bbl', 'USD', 'ICE Indicative Archive', 0.017),
    makeAsset('USD / INR', usdInrRate, 'INR', 'INR', 'Frankfurter / RBI Indicative', 0.003),
  ];
}

// ============================================================================
// FORMATTING HELPERS
// ============================================================================
function formatMoney(val, currency = 'USD', decimals = 2) {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  const sign = val < 0 ? '-' : '';
  const absVal = Math.abs(Number(val));
  const sym = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : '';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return `${sign}${sym}${absVal.toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function formatSignedMoney(val, currency = 'USD', decimals = 2) {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  const prefix = val >= 0 ? '+' : '-';
  const absVal = Math.abs(Number(val));
  const sym = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : '';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return `${prefix}${sym}${absVal.toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function formatNumber(val, decimals = 2) {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return Number(val).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatIST(dateObj) {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(dateObj);
  } catch {
    return dateObj.toLocaleTimeString();
  }
}

function safeReadStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  // Persisted Preferences
  const [darkMode, setDarkMode] = useState(() => safeReadStorage(STORAGE_KEYS.THEME, true));
  const [displayCurrency, setDisplayCurrency] = useState(() => safeReadStorage(STORAGE_KEYS.CURRENCY, 'USD'));
  const [goldUnit, setGoldUnit] = useState(() => safeReadStorage(STORAGE_KEYS.GOLD_UNIT, 'OZ'));
  const [watchlist, setWatchlist] = useState(() =>
    safeReadStorage(STORAGE_KEYS.WATCHLIST, ['COMEX_GOLD', 'WTI_CRUDE', 'USD_INR', 'NIFTY50', 'NASDAQ'])
  );
  const [alerts, setAlerts] = useState(() => safeReadStorage(STORAGE_KEYS.ALERTS, []));

  // Market State
  const [instruments, setInstruments] = useState(INITIAL_INSTRUMENTS);
  const [flashMap, setFlashMap] = useState({});
  const [fxSource, setFxSource] = useState('INDICATIVE');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshToast, setRefreshToast] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(() => new Date());
  const [istClock, setIstClock] = useState(() => new Date());

  // Section States
  const [showWatchlistOnly, setShowWatchlistOnly] = useState(false);
  const [goldTimeframe, setGoldTimeframe] = useState('1M');
  const [goldChartType, setGoldChartType] = useState('AREA');
  const [tnPeriod, setTnPeriod] = useState('10D');
  const [crudeTab, setCrudeTab] = useState('WTI_CRUDE');
  const [crudeTimeframe, setCrudeTimeframe] = useState('1M');

  // FX Converter State
  const [fxDirection, setFxDirection] = useState('USD_TO_INR');
  const [fxInput, setFxInput] = useState('1000');

  // Historical Calendar State
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [histAssetTab, setHistAssetTab] = useState('GOLD');

  // Modals & Drawers
  const [activeModalId, setActiveModalId] = useState(null);
  const [modalTimeframe, setModalTimeframe] = useState('1M');
  const [modalChartType, setModalChartType] = useState('AREA');
  const [showWatchlistDrawer, setShowWatchlistDrawer] = useState(false);
  const [showAlertsDrawer, setShowAlertsDrawer] = useState(false);
  const [showDataSourcesModal, setShowDataSourcesModal] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Alert creation form state
  const [alertInstrumentId, setAlertInstrumentId] = useState('COMEX_GOLD');
  const [alertCondition, setAlertCondition] = useState('ABOVE');
  const [alertTarget, setAlertTarget] = useState('');

  // Persist Preferences
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.THEME, JSON.stringify(darkMode));
      window.localStorage.setItem(STORAGE_KEYS.CURRENCY, JSON.stringify(displayCurrency));
      window.localStorage.setItem(STORAGE_KEYS.GOLD_UNIT, JSON.stringify(goldUnit));
      window.localStorage.setItem(STORAGE_KEYS.WATCHLIST, JSON.stringify(watchlist));
      window.localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(alerts));
    } catch {
      // Ignore storage errors in restricted sandboxes
    }
  }, [darkMode, displayCurrency, goldUnit, watchlist, alerts]);

  // Live IST Clock
  useEffect(() => {
    const timer = setInterval(() => setIstClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch live USD/INR from Frankfurter API (free, no key required) with graceful fallback
  const fetchLiveFx = useCallback(async () => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      const res = await fetch('https://api.frankfurter.app/latest?from=USD&to=INR', {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) throw new Error('FX fetch failed');
      const data = await res.json();
      if (data?.rates?.INR && Number.isFinite(data.rates.INR)) {
        const liveRate = Number(data.rates.INR.toFixed(2));
        setInstruments((prev) =>
          prev.map((item) =>
            item.id === 'USD_INR'
              ? {
                  ...item,
                  price: liveRate,
                  high: Math.max(item.high, liveRate),
                  low: Math.min(item.low, liveRate),
                }
              : item
          )
        );
        setFxSource('LIVE_FRANKFURTER');
      }
    } catch {
      setFxSource('INDICATIVE');
    }
  }, []);

  useEffect(() => {
    fetchLiveFx();
  }, [fetchLiveFx]);

  // Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        if (e.key === 'Escape') {
          setShowSearchModal(false);
        }
        return;
      }
      if (e.key === '/') {
        e.preventDefault();
        setShowSearchModal(true);
      } else if (e.key === '?') {
        e.preventDefault();
        setShowShortcutsModal((v) => !v);
      } else if (e.key === 'Escape') {
        setActiveModalId(null);
        setShowSearchModal(false);
        setShowWatchlistDrawer(false);
        setShowAlertsDrawer(false);
        setShowDataSourcesModal(false);
        setShowShortcutsModal(false);
      } else if (e.key.toLowerCase() === 't') {
        setDarkMode((v) => !v);
      } else if (e.key.toLowerCase() === 'c') {
        setDisplayCurrency((v) => (v === 'USD' ? 'INR' : 'USD'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Derived FX rate & key instruments
  const usdInrInst = useMemo(() => instruments.find((i) => i.id === 'USD_INR') || INITIAL_INSTRUMENTS[3], [instruments]);
  const usdInrRate = usdInrInst.price;
  const comexGold = useMemo(() => instruments.find((i) => i.id === 'COMEX_GOLD') || INITIAL_INSTRUMENTS[0], [instruments]);
  const activeCrude = useMemo(() => instruments.find((i) => i.id === crudeTab) || INITIAL_INSTRUMENTS[1], [instruments, crudeTab]);
  const modalInstrument = useMemo(() => instruments.find((i) => i.id === activeModalId) || null, [instruments, activeModalId]);

  // Currency Conversion Helper
  const convertValue = useCallback(
    (value, nativeCurrency) => {
      if (nativeCurrency === 'USD' && displayCurrency === 'INR') {
        return { value: value * usdInrRate, currency: 'INR' };
      }
      return { value, currency: nativeCurrency };
    },
    [displayCurrency, usdInrRate]
  );

  // Refresh Market Data (Strict Market-Hours Locking: CLOSED markets never change)
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    const now = new Date();
    const fxStatus = getExchangeStatus('FX', now);
    if (fxStatus.status !== 'CLOSED') {
      await fetchLiveFx();
    }

    let openUpdatedCount = 0;
    let closedLockedCount = 0;
    const newFlashes = {};

    setInstruments((prev) =>
      prev.map((item) => {
        const exStatus = getExchangeStatus(item.exchange, now);
        if (exStatus.status === 'CLOSED') {
          closedLockedCount += 1;
          return item;
        }
        openUpdatedCount += 1;
        if (item.id === 'USD_INR' && fxSource === 'LIVE_FRANKFURTER') return item;
        const deltaPct = (Math.random() - 0.49) * 0.004;
        const nextPrice = Number((item.price * (1 + deltaPct)).toFixed(item.decimals));
        newFlashes[item.id] = nextPrice >= item.price ? 'up' : 'down';
        return {
          ...item,
          price: nextPrice,
          high: Math.max(item.high, nextPrice),
          low: Math.min(item.low, nextPrice),
        };
      })
    );

    setFlashMap(newFlashes);
    setLastUpdated(now);
    setRefreshToast(`Refreshed: ${openUpdatedCount} open markets updated • ${closedLockedCount} closed markets locked`);
    setTimeout(() => setIsRefreshing(false), 550);
    setTimeout(() => setFlashMap({}), 1200);
    setTimeout(() => setRefreshToast(null), 4200);
  }, [fetchLiveFx, fxSource]);

  const toggleWatchlist = (id, e) => {
    if (e) e.stopPropagation();
    setWatchlist((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  // COMEX Gold Series with Unit (Troy Ounce vs Gram) & Currency Conversion
  const goldUnitFactor = goldUnit === 'GRAM' ? 1 / TROY_OUNCE_TO_GRAMS : 1;
  const goldCurrencyFactor = displayCurrency === 'INR' ? usdInrRate : 1;
  const goldMultiplier = goldUnitFactor * goldCurrencyFactor;

  const comexGoldSeries = useMemo(() => {
    const raw = generateSeries('COMEX_GOLD', comexGold.price, goldTimeframe);
    return raw.map((pt) => ({
      ...pt,
      open: Number((pt.open * goldMultiplier).toFixed(2)),
      high: Number((pt.high * goldMultiplier).toFixed(2)),
      low: Number((pt.low * goldMultiplier).toFixed(2)),
      close: Number((pt.close * goldMultiplier).toFixed(2)),
      range: [Number((pt.low * goldMultiplier).toFixed(2)), Number((pt.high * goldMultiplier).toFixed(2))],
    }));
  }, [comexGold.price, goldTimeframe, goldMultiplier]);

  // India Gold (Chennai) Historical Trend
  const tnTrendSeries = useMemo(() => {
    const days = tnPeriod === '30D' ? 30 : 10;
    const s22 = generateSeries('INDIA_GOLD_22K_CHENNAI', INDIA_GOLD_CHENNAI.k22, '1M', days);
    const s24 = generateSeries('INDIA_GOLD_24K_CHENNAI', INDIA_GOLD_CHENNAI.k24, '1M', days);
    return s22.map((pt, i) => ({
      label: pt.label,
      k22: Math.round(pt.close),
      k24: Math.round(s24[i]?.close || pt.close * 1.09),
    }));
  }, [tnPeriod]);

  // Crude Oil Series
  const crudeSeries = useMemo(() => {
    const raw = generateSeries(activeCrude.id, activeCrude.price, crudeTimeframe);
    const mult = displayCurrency === 'INR' ? usdInrRate : 1;
    return raw.map((pt) => ({
      ...pt,
      close: Number((pt.close * mult).toFixed(2)),
    }));
  }, [activeCrude.id, activeCrude.price, crudeTimeframe, displayCurrency, usdInrRate]);

  // Overview Instruments & Top Mover
  const overviewList = useMemo(() => {
    const base = instruments.filter((i) => i.overview);
    return showWatchlistOnly ? base.filter((i) => watchlist.includes(i.id)) : base;
  }, [instruments, showWatchlistOnly, watchlist]);

  const { topGainer, topLoser } = useMemo(() => {
    const sorted = [...instruments].sort(
      (a, b) => (b.price - b.prevClose) / b.prevClose - (a.price - a.prevClose) / a.prevClose
    );
    return { topGainer: sorted[0], topLoser: sorted[sorted.length - 1] };
  }, [instruments]);

  // Calendar Days Grid
  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(calendarMonth), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(calendarMonth), { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
  }, [calendarMonth]);

  // Selected Historical Date Snapshot
  const selectedDateStatus = useMemo(() => getDateTradingStatus(selectedDate), [selectedDate]);
  const effectiveHistoricalDate = useMemo(
    () => (selectedDateStatus.isTradingDay ? selectedDate : getPreviousTradingDay(selectedDate)),
    [selectedDate, selectedDateStatus.isTradingDay]
  );
  const historicalSnapshot = useMemo(
    () => getHistoricalSnapshotForDate(effectiveHistoricalDate, usdInrRate),
    [effectiveHistoricalDate, usdInrRate]
  );

  // Historical Context Chart below calendar
  const historicalContextSeries = useMemo(() => {
    const cfg =
      histAssetTab === 'GOLD'
        ? { id: 'HIST_GOLD', base: comexGold.price * goldMultiplier, cur: displayCurrency }
        : histAssetTab === 'CRUDE'
        ? { id: 'HIST_CRUDE', base: activeCrude.price * (displayCurrency === 'INR' ? usdInrRate : 1), cur: displayCurrency }
        : { id: 'HIST_FX', base: usdInrRate, cur: 'INR' };
    const seedKey = `${cfg.id}_${format(effectiveHistoricalDate, 'yyyy-MM-dd')}`;
    return {
      series: generateSeries(seedKey, cfg.base, '1M', 30),
      currency: cfg.cur,
    };
  }, [histAssetTab, comexGold.price, goldMultiplier, displayCurrency, activeCrude.price, usdInrRate, effectiveHistoricalDate]);

  // Modal Chart Series
  const modalSeries = useMemo(() => {
    if (!modalInstrument) return [];
    const raw = generateSeries(modalInstrument.id, modalInstrument.price, modalTimeframe);
    const mult =
      modalInstrument.nativeCurrency === 'USD' && displayCurrency === 'INR' && modalInstrument.category !== 'EQUITY'
        ? usdInrRate
        : 1;
    return raw.map((pt) => ({
      ...pt,
      open: Number((pt.open * mult).toFixed(2)),
      high: Number((pt.high * mult).toFixed(2)),
      low: Number((pt.low * mult).toFixed(2)),
      close: Number((pt.close * mult).toFixed(2)),
      range: [Number((pt.low * mult).toFixed(2)), Number((pt.high * mult).toFixed(2))],
    }));
  }, [modalInstrument, modalTimeframe, displayCurrency, usdInrRate]);

  // FX Calculator Computed Result
  const fxConvertedResult = useMemo(() => {
    const num = parseFloat(fxInput);
    if (Number.isNaN(num) || num < 0) return 0;
    return fxDirection === 'USD_TO_INR' ? num * usdInrRate : num / usdInrRate;
  }, [fxInput, fxDirection, usdInrRate]);

  // Theme Classes
  const bgMain = darkMode ? 'bg-[#080B12] text-slate-100' : 'bg-[#F4F6FA] text-slate-900';
  const panelBg = darkMode
    ? 'bg-[#0F1522]/85 border-slate-800/90 backdrop-blur-md'
    : 'bg-white/95 border-slate-200/90 shadow-sm';
  const subPanelBg = darkMode ? 'bg-[#131B2C]/80 border-slate-800/80' : 'bg-slate-50 border-slate-200';
  const textMuted = darkMode ? 'text-slate-400' : 'text-slate-500';
  const gridStroke = darkMode ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.06)';

  const openModalFor = (id) => {
    setActiveModalId(id);
    setModalTimeframe('1M');
    setModalChartType('AREA');
  };

  const handleAddAlert = (e) => {
    e.preventDefault();
    const val = parseFloat(alertTarget);
    if (Number.isNaN(val) || val <= 0) return;
    const inst = instruments.find((i) => i.id === alertInstrumentId);
    if (!inst) return;
    setAlerts((prev) => [
      {
        id: `${Date.now()}`,
        instrumentId: inst.id,
        name: inst.shortName,
        condition: alertCondition,
        target: val,
        currency: inst.nativeCurrency,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    setAlertTarget('');
  };

  return (
    <div className={`min-h-[100dvh] transition-colors duration-300 relative overflow-x-clip ${bgMain}`}>
      <style>{`
        .font-mono-num {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-variant-numeric: tabular-nums;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        @keyframes aurumTicker {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-aurum-ticker {
          display: flex;
          width: max-content;
          animation: aurumTicker 46s linear infinite;
        }
        .animate-aurum-ticker:hover {
          animation-play-state: paused;
        }
        @keyframes flashGreen {
          0% { background-color: rgba(16, 185, 129, 0.28); }
          100% { background-color: transparent; }
        }
        @keyframes flashRed {
          0% { background-color: rgba(244, 63, 94, 0.28); }
          100% { background-color: transparent; }
        }
        .flash-up { animation: flashGreen 1.1s ease-out; }
        .flash-down { animation: flashRed 1.1s ease-out; }
        @media (prefers-reduced-motion: reduce) {
          .animate-aurum-ticker { animation: none; }
        }
      `}</style>

      {/* Subtle Ambient Terminal Glow & Grid */}
      {darkMode && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <div
            className="absolute -top-40 left-1/4 w-[520px] h-[520px] rounded-full opacity-[0.07] blur-3xl"
            style={{ background: 'radial-gradient(circle, #D4AF37 0%, transparent 70%)' }}
          />
          <div
            className="absolute top-1/2 -right-32 w-[480px] h-[480px] rounded-full opacity-[0.06] blur-3xl"
            style={{ background: 'radial-gradient(circle, #38BDF8 0%, transparent 70%)' }}
          />
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
        </div>
      )}

      {/* ==================================================================== */}
      {/* 1. STICKY TOP NAVIGATION BAR                                         */}
      {/* ==================================================================== */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-xl transition-colors pt-[env(safe-area-inset-top)] ${
          darkMode ? 'bg-[#080B12]/90 border-slate-800/90' : 'bg-white/90 border-slate-200'
        }`}
      >
        <div className="max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          {/* Left: AURUM Emblem + Title + Live IST Clock */}
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <motion.div
              initial={{ rotate: -10, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-md bg-gradient-to-br from-[#F5D061] via-[#D4AF37] to-[#8C6D1F] p-[1px] shadow-lg shadow-[#D4AF37]/20 shrink-0"
            >
              <div className="w-full h-full rounded-[5px] bg-[#0B0F1A] flex items-center justify-center">
                <span className="text-[#F5D061] font-black text-sm sm:text-base tracking-tighter">Au</span>
              </div>
            </motion.div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-lg font-extrabold tracking-[0.18em] sm:tracking-[0.2em] bg-gradient-to-r from-[#F5D061] via-[#D4AF37] to-[#F5D061] bg-clip-text text-transparent">
                  AURUM
                </h1>
                <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase rounded bg-amber-500/10 text-amber-400 border border-amber-500/25">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  INDICATIVE TERMINAL
                </span>
              </div>
              <p className={`text-[9px] sm:text-[10px] tracking-[0.14em] sm:tracking-[0.18em] uppercase truncate ${textMuted}`}>
                GLOBAL MARKETS. ONE VIEW.
              </p>
            </div>

            <div className={`hidden lg:flex items-center gap-2 pl-4 border-l ${darkMode ? 'border-slate-800' : 'border-slate-200'}`}>
              <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span className="font-mono-num text-xs font-medium whitespace-nowrap">{formatIST(istClock)} IST</span>
            </div>
          </div>

          {/* Right: Controls (Optimized for iPhone 15, iPad Air 13", and Laptop) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Active FX Rate Pill */}
            <div
              className={`hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-mono-num ${subPanelBg}`}
              title="Active USD/INR conversion rate"
            >
              <span className={textMuted}>$1 =</span>
              <span className="font-semibold text-[#D4AF37]">₹{usdInrRate.toFixed(2)}</span>
              {fxSource === 'LIVE_FRANKFURTER' && (
                <span className="text-[9px] px-1 rounded bg-emerald-500/15 text-emerald-400 font-sans font-semibold">
                  LIVE
                </span>
              )}
            </div>

            {/* Currency Switch */}
            <div className={`flex items-center p-0.5 rounded border ${subPanelBg}`}>
              {['USD', 'INR'].map((cur) => (
                <button
                  key={cur}
                  onClick={() => setDisplayCurrency(cur)}
                  className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-bold rounded transition-all ${
                    displayCurrency === cur
                      ? 'bg-[#D4AF37] text-[#080B12] shadow-sm'
                      : `${textMuted} hover:text-[#D4AF37]`
                  }`}
                >
                  {cur === 'USD' ? '$ USD' : '₹ INR'}
                </button>
              ))}
            </div>

            {/* Quick Search (iPad & Laptop; moved to bottom bar on iPhone) */}
            <button
              onClick={() => setShowSearchModal(true)}
              className={`hidden sm:flex p-2 rounded border transition-colors ${subPanelBg} hover:border-[#D4AF37]/60`}
              title="Search instruments (/)"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Watchlist Drawer (iPad & Laptop; moved to bottom bar on iPhone) */}
            <button
              onClick={() => setShowWatchlistDrawer(true)}
              className={`hidden sm:flex relative p-2 rounded border transition-colors ${subPanelBg} hover:border-[#D4AF37]/60`}
              title="Watchlist"
            >
              <Star className="w-4 h-4 text-[#D4AF37]" />
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#D4AF37] text-[#080B12] text-[10px] font-bold flex items-center justify-center">
                {watchlist.length}
              </span>
            </button>

            {/* Alerts Drawer (iPad & Laptop; moved to bottom bar on iPhone) */}
            <button
              onClick={() => setShowAlertsDrawer(true)}
              className={`hidden sm:flex relative p-2 rounded border transition-colors ${subPanelBg} hover:border-[#D4AF37]/60`}
              title="Price Alerts"
            >
              <Bell className="w-4 h-4" />
              {alerts.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-sky-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {alerts.length}
                </span>
              )}
            </button>

            {/* Refresh Button (iPad & Laptop; also in bottom bar on iPhone) */}
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-2 rounded border text-xs font-semibold transition-all ${subPanelBg} hover:border-[#D4AF37]/70`}
              title={`Last updated: ${formatIST(lastUpdated)} IST`}
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#D4AF37] ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">Refresh</span>
            </button>

            {/* Theme Switch */}
            <button
              onClick={() => setDarkMode((v) => !v)}
              className={`p-2 rounded border transition-colors ${subPanelBg} hover:border-[#D4AF37]/60`}
              title="Toggle Theme (T)"
            >
              {darkMode ? <Sun className="w-4 h-4 text-[#F5D061]" /> : <Moon className="w-4 h-4 text-slate-700" />}
            </button>

            {/* Data Sources & Shortcuts */}
            <button
              onClick={() => setShowDataSourcesModal(true)}
              className={`hidden sm:flex p-2 rounded border transition-colors ${subPanelBg} hover:border-[#D4AF37]/60`}
              title="Data Sources & Architecture"
            >
              <Info className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowShortcutsModal(true)}
              className={`hidden lg:flex p-2 rounded border transition-colors ${subPanelBg} hover:border-[#D4AF37]/60`}
              title="Keyboard Shortcuts (?)"
            >
              <Keyboard className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Refresh Status Toast */}
      <AnimatePresence>
        {refreshToast && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-20 sm:bottom-5 left-3 right-3 sm:left-auto sm:right-5 z-50 px-4 py-2.5 rounded-md border border-[#D4AF37]/50 bg-[#0F1522]/95 text-slate-100 shadow-2xl backdrop-blur-md flex items-center gap-2 text-xs font-medium"
          >
            <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span>{refreshToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* 2. LIVE HORIZONTAL MARKET TICKER                                     */}
      {/* ==================================================================== */}
      <div
        className={`relative z-10 border-b overflow-hidden ${
          darkMode ? 'bg-[#0B0F1A]/95 border-slate-800/80' : 'bg-slate-100 border-slate-200'
        }`}
      >
        <div className="animate-aurum-ticker py-2">
          {[...instruments, ...instruments].map((inst, idx) => {
            const diff = inst.price - inst.prevClose;
            const pct = (diff / inst.prevClose) * 100;
            const pos = diff >= 0;
            const disp = inst.category === 'EQUITY' ? { value: inst.price, currency: '' } : convertValue(inst.price, inst.nativeCurrency);
            return (
              <button
                key={`${inst.id}_${idx}`}
                onClick={() => openModalFor(inst.id)}
                className={`flex items-center gap-2.5 px-4 border-r text-xs whitespace-nowrap transition-colors hover:text-[#D4AF37] ${
                  darkMode ? 'border-slate-800/80' : 'border-slate-300'
                }`}
              >
                <span className="font-bold tracking-wide">{inst.shortName}</span>
                <span className="font-mono-num font-semibold">
                  {inst.category === 'EQUITY'
                    ? formatNumber(disp.value, inst.decimals)
                    : formatMoney(disp.value, disp.currency, inst.decimals)}
                </span>
                <span className={`font-mono-num font-semibold ${pos ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {pos ? '+' : ''}
                  {pct.toFixed(2)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* MAIN CONTENT CONTAINER                                               */}
      {/* ==================================================================== */}
      <main className="relative z-10 max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-6 pt-4 sm:pt-5 pb-24 sm:pb-8 space-y-5 sm:space-y-6">
        {/* Compact Status Bar for iPhone 15 & iPad Portrait (IST Clock + FX Rate) */}
        <div className={`flex xl:hidden items-center justify-between gap-2 px-3 py-2 rounded-md border text-[11px] font-mono-num ${panelBg}`}>
          <div className="flex items-center gap-1.5 min-w-0">
            <Clock className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <span className="truncate">{formatIST(istClock)} IST</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className={textMuted}>$1 =</span>
            <span className="font-bold text-[#D4AF37]">₹{usdInrRate.toFixed(2)}</span>
            {fxSource === 'LIVE_FRANKFURTER' && (
              <span className="text-[9px] px-1 rounded bg-emerald-500/15 text-emerald-400 font-sans font-semibold">
                LIVE
              </span>
            )}
          </div>
        </div>

        {/* Daily Pulse Summary Strip */}
        <div className={`rounded-md border px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 text-xs ${panelBg}`}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="flex items-center gap-1.5 font-semibold text-[#D4AF37]">
              <Activity className="w-3.5 h-3.5" />
              SESSION PULSE
            </span>
            <span className="flex items-center gap-1.5">
              <span className={textMuted}>Top Gainer:</span>
              <button
                onClick={() => openModalFor(topGainer.id)}
                className="font-semibold hover:underline text-emerald-400 font-mono-num"
              >
                {topGainer.shortName} (+{(((topGainer.price - topGainer.prevClose) / topGainer.prevClose) * 100).toFixed(2)}%)
              </button>
            </span>
            <span className="flex items-center gap-1.5">
              <span className={textMuted}>Top Decliner:</span>
              <button
                onClick={() => openModalFor(topLoser.id)}
                className="font-semibold hover:underline text-rose-400 font-mono-num"
              >
                {topLoser.shortName} ({(((topLoser.price - topLoser.prevClose) / topLoser.prevClose) * 100).toFixed(2)}%)
              </button>
            </span>
          </div>
          <div className={`flex items-center gap-3 font-mono-num ${textMuted}`}>
            <span className="text-[11px]">Updated: {format(lastUpdated, 'HH:mm:ss')} IST</span>
            <button
              onClick={() => setShowWatchlistOnly((v) => !v)}
              className={`px-2.5 py-1 rounded border text-[11px] font-sans font-semibold transition-colors ${
                showWatchlistOnly
                  ? 'bg-[#D4AF37] text-[#080B12] border-[#D4AF37]'
                  : `${subPanelBg} hover:border-[#D4AF37]/60`
              }`}
            >
              {showWatchlistOnly ? 'Watchlist' : 'All Markets'}
            </button>
          </div>
        </div>

        {/* ================================================================== */}
        {/* 3. GLOBAL MARKET OVERVIEW GRID                                     */}
        {/* ================================================================== */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs sm:text-sm font-bold tracking-[0.16em] uppercase flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#D4AF37]" />
              GLOBAL MARKET OVERVIEW
            </h2>
            <span className={`text-xs ${textMuted}`}>Click any instrument for full interactive chart</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {overviewList.map((inst, idx) => {
              const diff = inst.price - inst.prevClose;
              const pct = (diff / inst.prevClose) * 100;
              const pos = diff >= 0;
              const disp =
                inst.category === 'EQUITY'
                  ? { value: inst.price, currency: '' }
                  : convertValue(inst.price, inst.nativeCurrency);
              const dispChange =
                inst.category === 'EQUITY'
                  ? diff
                  : convertValue(diff, inst.nativeCurrency).value;
              const exStatus = getExchangeStatus(inst.exchange, istClock);
              const spark = generateSeries(inst.id, inst.price, '1W', 14);
              const flashCls = flashMap[inst.id] === 'up' ? 'flash-up' : flashMap[inst.id] === 'down' ? 'flash-down' : '';
              const isFav = watchlist.includes(inst.id);

              return (
                <motion.div
                  key={inst.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03, duration: 0.3 }}
                  whileHover={{ y: -2 }}
                  onClick={() => openModalFor(inst.id)}
                  className={`cursor-pointer rounded-md border p-3.5 transition-all hover:border-[#D4AF37]/60 ${panelBg} ${flashCls}`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm truncate">{inst.shortName}</span>
                        <span className={`text-[10px] font-mono-num px-1.5 py-0.5 rounded ${subPanelBg} ${textMuted}`}>
                          {inst.symbol}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            exStatus.status === 'OPEN'
                              ? 'bg-emerald-400'
                              : exStatus.status === 'PRE-MARKET'
                              ? 'bg-amber-400'
                              : exStatus.status === 'AFTER-HOURS'
                              ? 'bg-sky-400'
                              : 'bg-slate-500'
                          }`}
                        />
                        <span className={`text-[10px] uppercase tracking-wider ${textMuted}`}>{exStatus.label}</span>
                      </div>
                    </div>

                    <button
                      onClick={(e) => toggleWatchlist(inst.id, e)}
                      className="p-1 rounded hover:bg-slate-700/30 transition-colors"
                      title={isFav ? 'Remove from Watchlist' : 'Add to Watchlist'}
                    >
                      <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-[#D4AF37] text-[#D4AF37]' : textMuted}`} />
                    </button>
                  </div>

                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <div className="font-mono-num text-lg font-bold tracking-tight">
                        {inst.category === 'EQUITY'
                          ? formatNumber(disp.value, inst.decimals)
                          : formatMoney(disp.value, disp.currency, inst.decimals)}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className={`font-mono-num text-xs font-semibold flex items-center gap-0.5 ${
                            pos ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {pos ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                          {inst.category === 'EQUITY'
                            ? `${pos ? '+' : ''}${formatNumber(dispChange, inst.decimals)}`
                            : formatSignedMoney(dispChange, disp.currency, inst.decimals)}{' '}
                          ({pos ? '+' : ''}
                          {pct.toFixed(2)}%)
                        </span>
                      </div>
                    </div>

                    {/* Mini Sparkline */}
                    <div className="w-24 h-10 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={spark}>
                          <defs>
                            <linearGradient id={`sp_${inst.id}`} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={pos ? '#10B981' : '#F43F5E'} stopOpacity={0.35} />
                              <stop offset="95%" stopColor={pos ? '#10B981' : '#F43F5E'} stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <Area
                            type="monotone"
                            dataKey="close"
                            stroke={pos ? '#10B981' : '#F43F5E'}
                            strokeWidth={1.7}
                            fill={`url(#sp_${inst.id})`}
                            isAnimationActive={false}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* ================================================================== */}
        {/* 4 & 5. COMEX GOLD TRACKER + INDIA GOLD MARKET (CHENNAI ONLY)       */}
        {/* ================================================================== */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* 4. COMEX GOLD TRACKER (7 cols) */}
          <div className={`xl:col-span-7 min-w-0 rounded-md border p-4 sm:p-5 flex flex-col justify-between ${panelBg}`}>
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Coins className="w-4 h-4 text-[#D4AF37]" />
                    <h2 className="text-sm sm:text-base font-bold tracking-wider uppercase">COMEX GOLD FUTURES (GC)</h2>
                  </div>
                  <p className={`text-xs mt-0.5 ${textMuted}`}>
                    International Spot & Futures Benchmark · 1 Troy Oz = 31.1034768 g
                  </p>
                </div>

                {/* Animated Troy Ounce / Gram Switch */}
                <div className={`flex items-center p-0.5 rounded border ${subPanelBg}`}>
                  {[
                    { key: 'OZ', label: 'TROY OUNCE' },
                    { key: 'GRAM', label: 'GRAM' },
                  ].map((u) => (
                    <button
                      key={u.key}
                      onClick={() => setGoldUnit(u.key)}
                      className={`px-3 py-1 text-[11px] font-bold tracking-wider rounded transition-all ${
                        goldUnit === u.key
                          ? 'bg-[#D4AF37] text-[#080B12] shadow-sm'
                          : `${textMuted} hover:text-[#D4AF37]`
                      }`}
                    >
                      {u.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price & OHLC Stats */}
              {(() => {
                const price = comexGold.price * goldMultiplier;
                const prevClose = comexGold.prevClose * goldMultiplier;
                const open = comexGold.open * goldMultiplier;
                const high = comexGold.high * goldMultiplier;
                const low = comexGold.low * goldMultiplier;
                const change = price - prevClose;
                const pct = (change / prevClose) * 100;
                const pos = change >= 0;
                const cur = displayCurrency;
                const unitLabel = goldUnit === 'OZ' ? 'per troy oz' : 'per gram';

                return (
                  <>
                    <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono-num text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F5D061]">
                            {formatMoney(price, cur, 2)}
                          </span>
                          <span className={`text-xs font-semibold uppercase ${textMuted}`}>{unitLabel}</span>
                        </div>
                        <div
                          className={`font-mono-num text-sm font-semibold mt-1 flex items-center gap-1.5 ${
                            pos ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {pos ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                          {formatSignedMoney(change, cur, 2)} ({pos ? '+' : ''}
                          {pct.toFixed(2)}%)
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {['AREA', 'LINE', 'OHLC'].map((ct) => (
                          <button
                            key={ct}
                            onClick={() => setGoldChartType(ct)}
                            className={`px-2 py-1 text-[10px] font-bold rounded border ${
                              goldChartType === ct
                                ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#F5D061]'
                                : `${subPanelBg} ${textMuted}`
                            }`}
                          >
                            {ct}
                          </button>
                        ))}
                        <button
                          onClick={() => openModalFor('COMEX_GOLD')}
                          className={`p-1.5 rounded border ${subPanelBg} hover:border-[#D4AF37]`}
                          title="Full-screen chart"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4">
                      {[
                        { label: 'Day High', val: formatMoney(high, cur, 2) },
                        { label: 'Day Low', val: formatMoney(low, cur, 2) },
                        { label: 'Open', val: formatMoney(open, cur, 2) },
                        { label: 'Prev Close', val: formatMoney(prevClose, cur, 2) },
                        { label: 'Volume', val: comexGold.volume },
                      ].map((stat) => (
                        <div key={stat.label} className={`p-2.5 rounded border ${subPanelBg}`}>
                          <div className={`text-[10px] uppercase tracking-wider ${textMuted}`}>{stat.label}</div>
                          <div className="font-mono-num text-xs sm:text-sm font-bold mt-0.5">{stat.val}</div>
                        </div>
                      ))}
                    </div>
                  </>
                );
              })()}

              {/* Timeframe Selector */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
                  {['1D', '1W', '1M', '3M', '6M', '1Y', '5Y'].map((tf) => (
                    <button
                      key={tf}
                      onClick={() => setGoldTimeframe(tf)}
                      className={`px-2.5 py-1 sm:px-2 sm:py-0.5 text-[11px] font-mono-num font-semibold rounded shrink-0 ${
                        goldTimeframe === tf ? 'bg-[#D4AF37] text-[#080B12]' : `${subPanelBg} ${textMuted} hover:text-[#D4AF37]`
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
                <span className={`text-[10px] font-mono-num uppercase ${textMuted}`}>
                  Unit: {goldUnit === 'OZ' ? 'Troy Ounce (31.1035g)' : '1 Gram'}
                </span>
              </div>

              {/* Interactive Chart */}
              <div className="h-48 sm:h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {goldChartType === 'OHLC' ? (
                    <ComposedChart data={comexGoldSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                      <YAxis
                        domain={['auto', 'auto']}
                        tick={{ fontSize: 10, fill: '#94A3B8' }}
                        tickLine={false}
                        axisLine={false}
                        width={62}
                        tickFormatter={(v) => formatMoney(v, displayCurrency, 0)}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: darkMode ? '#0F1522' : '#FFFFFF',
                          borderColor: '#D4AF37',
                          borderRadius: '6px',
                          fontSize: '11px',
                        }}
                        formatter={(val) => [formatMoney(Array.isArray(val) ? val[1] : val, displayCurrency, 2), 'Price']}
                      />
                      <Bar dataKey="range" fill="#D4AF37" opacity={0.45} barSize={6} />
                      <Line type="monotone" dataKey="close" stroke="#F5D061" strokeWidth={2} dot={false} />
                    </ComposedChart>
                  ) : goldChartType === 'LINE' ? (
                    <LineChart data={comexGoldSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                      <YAxis
                        domain={['auto', 'auto']}
                        tick={{ fontSize: 10, fill: '#94A3B8' }}
                        tickLine={false}
                        axisLine={false}
                        width={62}
                        tickFormatter={(v) => formatMoney(v, displayCurrency, 0)}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: darkMode ? '#0F1522' : '#FFFFFF',
                          borderColor: '#D4AF37',
                          borderRadius: '6px',
                          fontSize: '11px',
                        }}
                        formatter={(v) => [formatMoney(v, displayCurrency, 2), `Gold (${goldUnit === 'OZ' ? 'oz t' : 'g'})`]}
                      />
                      <Line type="monotone" dataKey="close" stroke="#F5D061" strokeWidth={2.2} dot={false} />
                    </LineChart>
                  ) : (
                    <AreaChart data={comexGoldSeries}>
                      <defs>
                        <linearGradient id="goldAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.38} />
                          <stop offset="95%" stopColor="#D4AF37" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                      <YAxis
                        domain={['auto', 'auto']}
                        tick={{ fontSize: 10, fill: '#94A3B8' }}
                        tickLine={false}
                        axisLine={false}
                        width={62}
                        tickFormatter={(v) => formatMoney(v, displayCurrency, 0)}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: darkMode ? '#0F1522' : '#FFFFFF',
                          borderColor: '#D4AF37',
                          borderRadius: '6px',
                          fontSize: '11px',
                        }}
                        formatter={(v) => [formatMoney(v, displayCurrency, 2), `Gold (${goldUnit === 'OZ' ? 'oz t' : 'g'})`]}
                      />
                      <Area type="monotone" dataKey="close" stroke="#F5D061" strokeWidth={2.2} fill="url(#goldAreaGrad)" />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* 5. INDIA GOLD MARKET TRACKER — CHENNAI ONLY (5 cols) */}
          <div className={`xl:col-span-5 min-w-0 rounded-md border p-4 sm:p-5 flex flex-col justify-between ${panelBg}`}>
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm sm:text-base font-bold tracking-wider uppercase flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#D4AF37]" />
                      INDIA GOLD MARKET
                    </h2>
                    <span className="text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 rounded bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F5D061]">
                      CHENNAI
                    </span>
                  </div>
                  <p className={`text-xs mt-0.5 ${textMuted}`}>
                    Domestic Retail Bullion · {INDIA_GOLD_CHENNAI.note}
                  </p>
                </div>
              </div>

              {/* 22K & 24K Side-by-Side Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                {[
                  {
                    title: '22K Gold (916 Purity)',
                    cur: INDIA_GOLD_CHENNAI.k22,
                    prev: INDIA_GOLD_CHENNAI.prevK22,
                    badge: 'Jewellery Standard',
                  },
                  {
                    title: '24K Gold (999 Purity)',
                    cur: INDIA_GOLD_CHENNAI.k24,
                    prev: INDIA_GOLD_CHENNAI.prevK24,
                    badge: '24K Fine Bullion',
                  },
                ].map((g) => {
                  const diff = g.cur - g.prev;
                  const pct = (diff / g.prev) * 100;
                  const pos = diff >= 0;
                  return (
                    <div key={g.title} className={`p-3.5 rounded border ${subPanelBg}`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-[#D4AF37]">{g.title}</span>
                        <span className={`text-[10px] ${textMuted}`}>{g.badge}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <div className={`text-[10px] uppercase ${textMuted}`}>Per Gram (1g)</div>
                          <div className="font-mono-num text-lg font-bold">{formatMoney(g.cur, 'INR', 0)}</div>
                        </div>
                        <div>
                          <div className={`text-[10px] uppercase ${textMuted}`}>1 Sovereign (8g)</div>
                          <div className="font-mono-num text-lg font-bold">{formatMoney(g.cur * 8, 'INR', 0)}</div>
                        </div>
                      </div>
                      <div className="mt-2 pt-2 border-t border-slate-700/40 flex items-center justify-between text-[11px] font-mono-num">
                        <span className={textMuted}>Prev: {formatMoney(g.prev, 'INR', 0)}</span>
                        <span className={pos ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                          {formatSignedMoney(diff, 'INR', 0)}/g ({pos ? '+' : ''}
                          {pct.toFixed(2)}%)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Historical Trend Chart */}
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-semibold uppercase tracking-wider ${textMuted}`}>
                  Chennai 22K / 24K Trend (₹/g)
                </span>
                <div className="flex gap-1">
                  {['10D', '30D'].map((p) => (
                    <button
                      key={p}
                      onClick={() => setTnPeriod(p)}
                      className={`px-2 py-0.5 text-[10px] font-mono-num rounded ${
                        tnPeriod === p ? 'bg-[#D4AF37] text-[#080B12] font-bold' : `${subPanelBg} ${textMuted}`
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <div className="h-36 w-full mb-3">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={tnTrendSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                    <YAxis
                      domain={['auto', 'auto']}
                      tick={{ fontSize: 10, fill: '#94A3B8' }}
                      tickLine={false}
                      axisLine={false}
                      width={52}
                      tickFormatter={(v) => `₹${v}`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: darkMode ? '#0F1522' : '#FFFFFF',
                        borderColor: '#D4AF37',
                        borderRadius: '6px',
                        fontSize: '11px',
                      }}
                    />
                    <Line type="monotone" dataKey="k24" name="24K (₹/g)" stroke="#F5D061" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="k22" name="22K (₹/g)" stroke="#38BDF8" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Mandatory Transparency Disclaimer */}
            <div
              className={`p-2.5 rounded border text-[11px] leading-relaxed flex items-start gap-2 ${
                darkMode
                  ? 'bg-amber-500/5 border-amber-500/25 text-amber-200/80'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                <strong>Indicative Retail Rate:</strong> Domestic India (Chennai) retail gold prices differ from COMEX
                futures due to customs/import duties, 3% GST, USD/INR conversion, and local bullion association
                premiums.
              </span>
            </div>
          </div>
        </section>

        {/* ================================================================== */}
        {/* 6 & 7. CRUDE OIL TRACKER + USD/INR CURRENCY TRACKER & CONVERTER    */}
        {/* ================================================================== */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Crude Oil Tracker (7 cols) */}
          <div className={`lg:col-span-7 min-w-0 rounded-md border p-4 sm:p-5 ${panelBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-sm sm:text-base font-bold tracking-wider uppercase flex items-center gap-2">
                  <Flame className="w-4 h-4 text-sky-400" />
                  ENERGY & CRUDE OIL TRACKER
                </h2>
                <p className={`text-xs mt-0.5 ${textMuted}`}>Per Barrel (bbl) · Delayed / Indicative Feed</p>
              </div>

              <div className={`flex items-center p-0.5 rounded border ${subPanelBg}`}>
                {[
                  { id: 'WTI_CRUDE', label: 'WTI Crude' },
                  { id: 'BRENT_CRUDE', label: 'Brent Crude' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setCrudeTab(tab.id)}
                    className={`px-3 py-1 text-xs font-bold rounded transition-all ${
                      crudeTab === tab.id ? 'bg-sky-500 text-white' : `${textMuted} hover:text-sky-400`
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const disp = convertValue(activeCrude.price, 'USD');
              const diff = activeCrude.price - activeCrude.prevClose;
              const dispChange = convertValue(diff, 'USD').value;
              const pct = (diff / activeCrude.prevClose) * 100;
              const pos = diff >= 0;

              return (
                <>
                  <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono-num text-2xl sm:text-3xl font-extrabold">
                          {formatMoney(disp.value, disp.currency, 2)}
                        </span>
                        <span className={`text-xs ${textMuted}`}>/ barrel</span>
                      </div>
                      <div className={`font-mono-num text-xs font-semibold mt-0.5 ${pos ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {formatSignedMoney(dispChange, disp.currency, 2)} ({pos ? '+' : ''}
                        {pct.toFixed(2)}%)
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {['1D', '1W', '1M', '3M', '6M', '1Y', '5Y'].map((tf) => (
                        <button
                          key={tf}
                          onClick={() => setCrudeTimeframe(tf)}
                          className={`px-2 py-0.5 text-[10px] font-mono-num font-semibold rounded ${
                            crudeTimeframe === tf ? 'bg-sky-500 text-white' : `${subPanelBg} ${textMuted}`
                          }`}
                        >
                          {tf}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {[
                      { label: 'Day High', val: formatMoney(convertValue(activeCrude.high, 'USD').value, disp.currency, 2) },
                      { label: 'Day Low', val: formatMoney(convertValue(activeCrude.low, 'USD').value, disp.currency, 2) },
                      { label: 'Prev Close', val: formatMoney(convertValue(activeCrude.prevClose, 'USD').value, disp.currency, 2) },
                    ].map((s) => (
                      <div key={s.label} className={`p-2.5 rounded border ${subPanelBg}`}>
                        <div className={`text-[10px] uppercase ${textMuted}`}>{s.label}</div>
                        <div className="font-mono-num text-xs sm:text-sm font-bold mt-0.5">{s.val}</div>
                      </div>
                    ))}
                  </div>

                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={crudeSeries}>
                        <defs>
                          <linearGradient id="crudeGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.32} />
                            <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                        <YAxis
                          domain={['auto', 'auto']}
                          tick={{ fontSize: 10, fill: '#94A3B8' }}
                          tickLine={false}
                          axisLine={false}
                          width={58}
                          tickFormatter={(v) => formatMoney(v, disp.currency, 0)}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: darkMode ? '#0F1522' : '#FFFFFF',
                            borderColor: '#38BDF8',
                            borderRadius: '6px',
                            fontSize: '11px',
                          }}
                          formatter={(v) => [formatMoney(v, disp.currency, 2), activeCrude.shortName]}
                        />
                        <Area type="monotone" dataKey="close" stroke="#38BDF8" strokeWidth={2} fill="url(#crudeGrad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </>
              );
            })()}
          </div>

          {/* USD / INR Currency Tracker & Interactive Converter (5 cols) */}
          <div className={`lg:col-span-5 min-w-0 rounded-md border p-4 sm:p-5 flex flex-col justify-between ${panelBg}`}>
            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-sm sm:text-base font-bold tracking-wider uppercase">USD / INR FOREIGN EXCHANGE</h2>
                  <p className={`text-xs mt-0.5 ${textMuted}`}>
                    {fxSource === 'LIVE_FRANKFURTER' ? 'Live Interbank Reference (Frankfurter API)' : 'Indicative Spot Reference'}
                  </p>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                    fxSource === 'LIVE_FRANKFURTER'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                  }`}
                >
                  {fxSource === 'LIVE_FRANKFURTER' ? 'LIVE FX' : 'INDICATIVE'}
                </span>
              </div>

              {(() => {
                const diff = usdInrInst.price - usdInrInst.prevClose;
                const pct = (diff / usdInrInst.prevClose) * 100;
                const pos = diff >= 0;
                return (
                  <div className="mb-4">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono-num text-3xl font-extrabold text-[#D4AF37]">
                        ₹{usdInrInst.price.toFixed(2)}
                      </span>
                      <span className={`text-xs ${textMuted}`}>per $1.00</span>
                    </div>
                    <div className={`font-mono-num text-xs font-semibold mt-0.5 ${pos ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {formatSignedMoney(diff, 'INR', 2)} ({pos ? '+' : ''}
                      {pct.toFixed(2)}%)
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-3">
                      {[
                        { label: 'Day High', val: `₹${usdInrInst.high.toFixed(2)}` },
                        { label: 'Day Low', val: `₹${usdInrInst.low.toFixed(2)}` },
                        { label: 'Prev Close', val: `₹${usdInrInst.prevClose.toFixed(2)}` },
                      ].map((s) => (
                        <div key={s.label} className={`p-2 rounded border ${subPanelBg}`}>
                          <div className={`text-[10px] uppercase ${textMuted}`}>{s.label}</div>
                          <div className="font-mono-num text-xs font-bold mt-0.5">{s.val}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Interactive Converter */}
              <div className={`p-3.5 rounded border ${subPanelBg}`}>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                    Instant FX Converter
                  </span>
                  <motion.button
                    whileTap={{ rotate: 180 }}
                    transition={{ duration: 0.3 }}
                    onClick={() => setFxDirection((d) => (d === 'USD_TO_INR' ? 'INR_TO_USD' : 'USD_TO_INR'))}
                    className="flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded bg-[#D4AF37]/15 text-[#F5D061] hover:bg-[#D4AF37]/25"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Swap
                  </motion.button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className={`text-[10px] uppercase font-semibold ${textMuted}`}>
                      {fxDirection === 'USD_TO_INR' ? 'Amount in US Dollars ($)' : 'Amount in Indian Rupees (₹)'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={fxInput}
                      onChange={(e) => setFxInput(e.target.value)}
                      className={`mt-1 w-full px-3 py-2.5 sm:py-2 rounded border font-mono-num text-base sm:text-sm font-bold outline-none focus:border-[#D4AF37] ${
                        darkMode ? 'bg-[#080B12] border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>

                  <div className={`p-3 rounded border ${darkMode ? 'bg-[#080B12]/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <div className={`text-[10px] uppercase ${textMuted}`}>
                      {fxDirection === 'USD_TO_INR' ? 'Converted Indian Rupees (₹)' : 'Converted US Dollars ($)'}
                    </div>
                    <div className="font-mono-num text-xl font-extrabold text-emerald-400 mt-0.5">
                      {fxDirection === 'USD_TO_INR'
                        ? formatMoney(fxConvertedResult, 'INR', 2)
                        : formatMoney(fxConvertedResult, 'USD', 2)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================== */}
        {/* 8. GLOBAL EQUITY MARKETS                                           */}
        {/* ================================================================== */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs sm:text-sm font-bold tracking-[0.16em] uppercase flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#D4AF37]" />
              GLOBAL EQUITY MARKETS
            </h2>
            <span className={`text-xs ${textMuted}`}>Exchange-local timezone session status</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {Object.entries(REGION_META).map(([regionKey, meta]) => {
              const regionIndices = instruments.filter((i) => i.category === 'EQUITY' && i.region === regionKey);
              const exStatus = getExchangeStatus(meta.exchange, istClock);

              return (
                <div key={regionKey} className={`rounded-md border p-4 ${panelBg}`}>
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800/60">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: meta.accent }} />
                      <span className="text-xs font-extrabold tracking-widest uppercase">{meta.label}</span>
                    </div>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                        exStatus.status === 'OPEN'
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                          : exStatus.status === 'PRE-MARKET'
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                          : 'bg-slate-500/10 border-slate-600/30 text-slate-400'
                      }`}
                    >
                      {exStatus.label}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {regionIndices.map((idx) => {
                      const diff = idx.price - idx.prevClose;
                      const pct = (diff / idx.prevClose) * 100;
                      const pos = diff >= 0;
                      const spark = generateSeries(idx.id, idx.price, '1W', 12);

                      return (
                        <div
                          key={idx.id}
                          onClick={() => openModalFor(idx.id)}
                          className={`cursor-pointer p-3 rounded border transition-all hover:border-[#D4AF37]/60 ${subPanelBg}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="font-bold text-sm">{idx.name}</div>
                              <div className={`text-[10px] font-mono-num mt-0.5 ${textMuted}`}>
                                H: {formatNumber(idx.high, 2)} · L: {formatNumber(idx.low, 2)}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-mono-num text-sm font-bold">{formatNumber(idx.price, 2)}</div>
                              <div className={`font-mono-num text-xs font-semibold ${pos ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {pos ? '+' : ''}
                                {formatNumber(diff, 2)} ({pos ? '+' : ''}
                                {pct.toFixed(2)}%)
                              </div>
                            </div>
                          </div>
                          <div className="h-8 w-full mt-2">
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={spark}>
                                <Line
                                  type="monotone"
                                  dataKey="close"
                                  stroke={pos ? '#10B981' : '#F43F5E'}
                                  strokeWidth={1.6}
                                  dot={false}
                                  isAnimationActive={false}
                                />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ================================================================== */}
        {/* 9. INTERACTIVE HISTORICAL TIME-TRAVEL CALENDAR                     */}
        {/* ================================================================== */}
        <section className={`rounded-md border p-4 sm:p-5 min-w-0 ${panelBg}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm sm:text-base font-bold tracking-wider uppercase flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#D4AF37]" />
                HISTORICAL MARKET TIME-TRAVEL CALENDAR
              </h2>
              <p className={`text-xs mt-0.5 ${textMuted}`}>
                Select any past date to inspect market closes · Weekends & holidays display the prior trading session separately
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCalendarMonth((m) => subMonths(m, 1))}
                className={`p-1.5 rounded border ${subPanelBg} hover:border-[#D4AF37]`}
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 py-1 text-xs font-bold tracking-wider uppercase min-w-[130px] text-center">
                {format(calendarMonth, 'MMMM yyyy')}
              </span>
              <button
                onClick={() => setCalendarMonth((m) => addMonths(m, 1))}
                className={`p-1.5 rounded border ${subPanelBg} hover:border-[#D4AF37]`}
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  const today = new Date();
                  setCalendarMonth(today);
                  setSelectedDate(today);
                }}
                className="ml-1 px-2.5 py-1 text-xs font-bold rounded bg-[#D4AF37] text-[#080B12]"
              >
                Today
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Calendar Grid (5 cols) */}
            <div className="lg:col-span-5">
              <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className={`text-[10px] font-bold uppercase py-1 ${textMuted}`}>
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((day) => {
                  const inMonth = isSameMonth(day, calendarMonth);
                  const isFuture = isAfter(startOfDay(day), startOfDay(new Date()));
                  const isToday = isSameDay(day, new Date());
                  const isSelected = isSameDay(day, selectedDate);
                  const status = getDateTradingStatus(day);

                  return (
                    <button
                      key={day.toISOString()}
                      disabled={isFuture}
                      onClick={() => setSelectedDate(day)}
                      className={`relative h-11 sm:h-10 rounded border text-xs font-mono-num flex flex-col items-center justify-center transition-all ${
                        isSelected
                          ? 'bg-[#D4AF37] text-[#080B12] border-[#D4AF37] font-extrabold shadow-md'
                          : isToday
                          ? 'border-sky-400 text-sky-400 font-bold'
                          : isFuture
                          ? 'opacity-30 cursor-not-allowed border-transparent'
                          : inMonth
                          ? `${subPanelBg} hover:border-[#D4AF37]/70`
                          : 'opacity-40 border-transparent'
                      }`}
                    >
                      <span>{format(day, 'd')}</span>
                      {!isFuture && (
                        <span
                          className={`w-1 h-1 rounded-full mt-0.5 ${
                            isSelected
                              ? 'bg-[#080B12]'
                              : status.isTradingDay
                              ? 'bg-emerald-400'
                              : 'bg-slate-500'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <div className={`flex items-center gap-4 mt-3 text-[10px] ${textMuted}`}>
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Trading Session
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-500" /> Weekend / Holiday
                </span>
              </div>
            </div>

            {/* Historical Details Panel (7 cols) */}
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={format(selectedDate, 'yyyy-MM-dd')}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold">{format(selectedDate, 'EEEE, MMMM d, yyyy')}</div>
                      <div className={`text-xs ${selectedDateStatus.isTradingDay ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {selectedDateStatus.reason}
                      </div>
                    </div>
                    {!selectedDateStatus.isTradingDay && (
                      <div className="px-2.5 py-1 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-medium">
                        Market Closed · Showing Prior Session: {format(effectiveHistoricalDate, 'MMM d, yyyy')}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {historicalSnapshot.map((asset) => {
                      const pos = asset.change >= 0;
                      const dispClose =
                        asset.currency === 'USD' && displayCurrency === 'INR'
                          ? { value: asset.close * usdInrRate, cur: 'INR' }
                          : { value: asset.close, cur: asset.currency };
                      const dispChange =
                        asset.currency === 'USD' && displayCurrency === 'INR'
                          ? asset.change * usdInrRate
                          : asset.change;
                      const dec = dispClose.cur === 'INR' && dispClose.value > 500 ? 0 : 2;

                      return (
                        <div key={asset.name} className={`p-3 rounded border ${subPanelBg}`}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-bold">{asset.name}</span>
                            <span className={`text-[10px] ${textMuted}`}>{asset.source}</span>
                          </div>
                          <div className="flex items-baseline justify-between">
                            <span className="font-mono-num text-base font-extrabold">
                              {formatMoney(dispClose.value, dispClose.cur, dec)}
                            </span>
                            <span className={`font-mono-num text-xs font-semibold ${pos ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {formatSignedMoney(dispChange, dispClose.cur, dec)} ({pos ? '+' : ''}
                              {asset.pct.toFixed(2)}%)
                            </span>
                          </div>
                          <div className={`text-[10px] font-mono-num mt-1.5 flex justify-between ${textMuted}`}>
                            <span>O: {formatMoney(asset.open, asset.currency, dec)}</span>
                            <span>H: {formatMoney(asset.high, asset.currency, dec)}</span>
                            <span>L: {formatMoney(asset.low, asset.currency, dec)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Historical Context Chart Below Calendar */}
          <div className="mt-5 pt-4 border-t border-slate-800/70">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider">
                30-Day Historical Context ending {format(effectiveHistoricalDate, 'MMM d, yyyy')}
              </span>
              <div className={`flex items-center p-0.5 rounded border ${subPanelBg}`}>
                {[
                  { key: 'GOLD', label: 'COMEX Gold' },
                  { key: 'CRUDE', label: 'Crude Oil' },
                  { key: 'FX', label: 'USD / INR' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setHistAssetTab(tab.key)}
                    className={`px-2.5 py-1 text-[11px] font-bold rounded ${
                      histAssetTab === tab.key ? 'bg-[#D4AF37] text-[#080B12]' : `${textMuted} hover:text-[#D4AF37]`
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={historicalContextSeries.series}>
                  <defs>
                    <linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#D4AF37" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                  <YAxis
                    domain={['auto', 'auto']}
                    tick={{ fontSize: 10, fill: '#94A3B8' }}
                    tickLine={false}
                    axisLine={false}
                    width={62}
                    tickFormatter={(v) => formatMoney(v, historicalContextSeries.currency, 0)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: darkMode ? '#0F1522' : '#FFFFFF',
                      borderColor: '#D4AF37',
                      borderRadius: '6px',
                      fontSize: '11px',
                    }}
                    formatter={(v) => [formatMoney(v, historicalContextSeries.currency, 2), histAssetTab]}
                  />
                  <Area type="monotone" dataKey="close" stroke="#F5D061" strokeWidth={2} fill="url(#histGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className={`pt-4 pb-8 border-t text-xs flex flex-wrap items-center justify-between gap-2 ${darkMode ? 'border-slate-800/80' : 'border-slate-200'} ${textMuted}`}>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
            <span>AURUM Global Markets Terminal · Static Frontend Edition (GitHub Pages Ready)</span>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={() => setShowDataSourcesModal(true)} className="hover:text-[#D4AF37]">
              Data Sources & Disclaimers
            </button>
            <button onClick={() => setShowShortcutsModal(true)} className="hover:text-[#D4AF37]">
              Shortcuts (?)
            </button>
          </div>
        </footer>
      </main>

      {/* ==================================================================== */}
      {/* MOBILE BOTTOM NAVIGATION BAR (iPhone 15 Ergonomic Control Bar)       */}
      {/* ==================================================================== */}
      <nav
        className={`sm:hidden fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-xl pb-[env(safe-area-inset-bottom)] ${
          darkMode ? 'bg-[#080B12]/95 border-slate-800/90' : 'bg-white/95 border-slate-200'
        }`}
      >
        <div className="grid grid-cols-5 h-14">
          <button
            onClick={() => setShowSearchModal(true)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${textMuted} active:text-[#D4AF37]`}
          >
            <Search className="w-4 h-4" />
            <span>Search</span>
          </button>

          <button
            onClick={() => setShowWatchlistDrawer(true)}
            className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${textMuted} active:text-[#D4AF37]`}
          >
            <div className="relative">
              <Star className="w-4 h-4 text-[#D4AF37]" />
              <span className="absolute -top-1.5 -right-2.5 px-1 min-w-[14px] h-[14px] rounded-full bg-[#D4AF37] text-[#080B12] text-[9px] font-bold flex items-center justify-center">
                {watchlist.length}
              </span>
            </div>
            <span>Watchlist</span>
          </button>

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#D4AF37]"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={() => setShowAlertsDrawer(true)}
            className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${textMuted} active:text-[#D4AF37]`}
          >
            <div className="relative">
              <Bell className="w-4 h-4" />
              {alerts.length > 0 && (
                <span className="absolute -top-1.5 -right-2 px-1 min-w-[14px] h-[14px] rounded-full bg-sky-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {alerts.length}
                </span>
              )}
            </div>
            <span>Alerts</span>
          </button>

          <button
            onClick={() => setShowDataSourcesModal(true)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${textMuted} active:text-[#D4AF37]`}
          >
            <Info className="w-4 h-4" />
            <span>Sources</span>
          </button>
        </div>
      </nav>

      {/* ==================================================================== */}
      {/* FULL-SCREEN INSTRUMENT CHART MODAL                                   */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {modalInstrument && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveModalId(null)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-6"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-4xl max-h-[90dvh] overflow-y-auto rounded-md border p-4 sm:p-5 shadow-2xl ${panelBg}`}
            >
              {(() => {
                const diff = modalInstrument.price - modalInstrument.prevClose;
                const pct = (diff / modalInstrument.prevClose) * 100;
                const pos = diff >= 0;
                const disp =
                  modalInstrument.category === 'EQUITY'
                    ? { value: modalInstrument.price, currency: '' }
                    : convertValue(modalInstrument.price, modalInstrument.nativeCurrency);
                const dispChange =
                  modalInstrument.category === 'EQUITY'
                    ? diff
                    : convertValue(diff, modalInstrument.nativeCurrency).value;
                const exStatus = getExchangeStatus(modalInstrument.exchange, istClock);

                return (
                  <>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-extrabold">{modalInstrument.name}</h3>
                          <span className={`text-xs font-mono-num px-2 py-0.5 rounded ${subPanelBg} ${textMuted}`}>
                            {modalInstrument.symbol}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-slate-500/15 text-slate-300">
                            {exStatus.label}
                          </span>
                        </div>
                        <div className="flex items-baseline gap-3 mt-1.5">
                          <span className="font-mono-num text-2xl sm:text-3xl font-extrabold">
                            {modalInstrument.category === 'EQUITY'
                              ? formatNumber(disp.value, modalInstrument.decimals)
                              : formatMoney(disp.value, disp.currency, modalInstrument.decimals)}
                          </span>
                          <span className={`font-mono-num text-sm font-semibold ${pos ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {modalInstrument.category === 'EQUITY'
                              ? `${pos ? '+' : ''}${formatNumber(dispChange, modalInstrument.decimals)}`
                              : formatSignedMoney(dispChange, disp.currency, modalInstrument.decimals)}{' '}
                            ({pos ? '+' : ''}
                            {pct.toFixed(2)}%)
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => toggleWatchlist(modalInstrument.id, e)}
                          className={`p-2 rounded border ${subPanelBg}`}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              watchlist.includes(modalInstrument.id) ? 'fill-[#D4AF37] text-[#D4AF37]' : textMuted
                            }`}
                          />
                        </button>
                        <button
                          onClick={() => setActiveModalId(null)}
                          className={`p-2 rounded border ${subPanelBg} hover:border-rose-400`}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex flex-wrap gap-1">
                        {['1D', '1W', '1M', '3M', '6M', '1Y', '5Y', 'MAX'].map((tf) => (
                          <button
                            key={tf}
                            onClick={() => setModalTimeframe(tf)}
                            className={`px-2.5 py-1 text-xs font-mono-num font-bold rounded ${
                              modalTimeframe === tf ? 'bg-[#D4AF37] text-[#080B12]' : `${subPanelBg} ${textMuted}`
                            }`}
                          >
                            {tf}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-1">
                        {['AREA', 'LINE', 'OHLC'].map((ct) => (
                          <button
                            key={ct}
                            onClick={() => setModalChartType(ct)}
                            className={`px-2.5 py-1 text-[10px] font-bold rounded border ${
                              modalChartType === ct
                                ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#F5D061]'
                                : `${subPanelBg} ${textMuted}`
                            }`}
                          >
                            {ct}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="h-56 sm:h-72 w-full mb-4">
                      <ResponsiveContainer width="100%" height="100%">
                        {modalChartType === 'OHLC' ? (
                          <ComposedChart data={modalSeries}>
                            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                            <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                            <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} width={64} />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: darkMode ? '#0F1522' : '#FFFFFF',
                                borderColor: '#D4AF37',
                                borderRadius: '6px',
                                fontSize: '11px',
                              }}
                            />
                            <Bar dataKey="range" fill={pos ? '#10B981' : '#F43F5E'} opacity={0.4} barSize={7} />
                            <Line type="monotone" dataKey="close" stroke={pos ? '#10B981' : '#F43F5E'} strokeWidth={2} dot={false} />
                          </ComposedChart>
                        ) : modalChartType === 'LINE' ? (
                          <LineChart data={modalSeries}>
                            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                            <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                            <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} width={64} />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: darkMode ? '#0F1522' : '#FFFFFF',
                                borderColor: '#D4AF37',
                                borderRadius: '6px',
                                fontSize: '11px',
                              }}
                            />
                            <Line type="monotone" dataKey="close" stroke={pos ? '#10B981' : '#F43F5E'} strokeWidth={2.2} dot={false} />
                          </LineChart>
                        ) : (
                          <AreaChart data={modalSeries}>
                            <defs>
                              <linearGradient id="modalArea" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={pos ? '#10B981' : '#F43F5E'} stopOpacity={0.35} />
                                <stop offset="95%" stopColor={pos ? '#10B981' : '#F43F5E'} stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                            <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                            <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} width={64} />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: darkMode ? '#0F1522' : '#FFFFFF',
                                borderColor: '#D4AF37',
                                borderRadius: '6px',
                                fontSize: '11px',
                              }}
                            />
                            <Area type="monotone" dataKey="close" stroke={pos ? '#10B981' : '#F43F5E'} strokeWidth={2.2} fill="url(#modalArea)" />
                          </AreaChart>
                        )}
                      </ResponsiveContainer>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {[
                        { label: 'Open', val: modalInstrument.open },
                        { label: 'High', val: modalInstrument.high },
                        { label: 'Low', val: modalInstrument.low },
                        { label: 'Prev Close', val: modalInstrument.prevClose },
                        { label: 'Volume', val: modalInstrument.volume, raw: true },
                      ].map((s) => (
                        <div key={s.label} className={`p-2.5 rounded border ${subPanelBg}`}>
                          <div className={`text-[10px] uppercase ${textMuted}`}>{s.label}</div>
                          <div className="font-mono-num text-xs font-bold mt-0.5">
                            {s.raw
                              ? s.val
                              : modalInstrument.category === 'EQUITY'
                              ? formatNumber(s.val, modalInstrument.decimals)
                              : formatMoney(
                                  convertValue(s.val, modalInstrument.nativeCurrency).value,
                                  convertValue(s.val, modalInstrument.nativeCurrency).currency,
                                  modalInstrument.decimals
                                )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* WATCHLIST DRAWER                                                     */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {showWatchlistDrawer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowWatchlistDrawer(false)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end"
          >
            <motion.div
              initial={{ x: 340 }}
              animate={{ x: 0 }}
              exit={{ x: 340 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-sm h-full border-l p-5 overflow-y-auto ${panelBg}`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                  <Star className="w-4 h-4 text-[#D4AF37] fill-[#D4AF37]" />
                  Watchlist ({watchlist.length})
                </h3>
                <button onClick={() => setShowWatchlistDrawer(false)} className={`p-1.5 rounded border ${subPanelBg}`}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              {watchlist.length === 0 ? (
                <p className={`text-xs ${textMuted}`}>No instruments pinned yet. Click the star icon on any market card.</p>
              ) : (
                <div className="space-y-2">
                  {instruments
                    .filter((i) => watchlist.includes(i.id))
                    .map((inst) => {
                      const diff = inst.price - inst.prevClose;
                      const pct = (diff / inst.prevClose) * 100;
                      const pos = diff >= 0;
                      const disp =
                        inst.category === 'EQUITY'
                          ? { value: inst.price, currency: '' }
                          : convertValue(inst.price, inst.nativeCurrency);
                      return (
                        <div
                          key={inst.id}
                          onClick={() => {
                            setShowWatchlistDrawer(false);
                            openModalFor(inst.id);
                          }}
                          className={`cursor-pointer p-3 rounded border flex items-center justify-between ${subPanelBg} hover:border-[#D4AF37]`}
                        >
                          <div>
                            <div className="font-bold text-xs">{inst.shortName}</div>
                            <div className={`text-[10px] font-mono-num ${textMuted}`}>{inst.symbol}</div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <div className="font-mono-num text-xs font-bold">
                                {inst.category === 'EQUITY'
                                  ? formatNumber(disp.value, inst.decimals)
                                  : formatMoney(disp.value, disp.currency, inst.decimals)}
                              </div>
                              <div className={`font-mono-num text-[11px] ${pos ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {pos ? '+' : ''}
                                {pct.toFixed(2)}%
                              </div>
                            </div>
                            <button
                              onClick={(e) => toggleWatchlist(inst.id, e)}
                              className="p-1 text-slate-400 hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* PRICE ALERTS DRAWER                                                  */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {showAlertsDrawer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAlertsDrawer(false)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end"
          >
            <motion.div
              initial={{ x: 340 }}
              animate={{ x: 0 }}
              exit={{ x: 340 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-sm h-full border-l p-5 overflow-y-auto ${panelBg}`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                  <Bell className="w-4 h-4 text-sky-400" />
                  Local Price Alerts
                </h3>
                <button onClick={() => setShowAlertsDrawer(false)} className={`p-1.5 rounded border ${subPanelBg}`}>
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddAlert} className={`p-3 rounded border space-y-2.5 mb-4 ${subPanelBg}`}>
                <div className="text-xs font-bold text-[#D4AF37]">Create Alert</div>
                <select
                  value={alertInstrumentId}
                  onChange={(e) => setAlertInstrumentId(e.target.value)}
                  className={`w-full px-2.5 py-1.5 rounded border text-xs ${
                    darkMode ? 'bg-[#080B12] border-slate-700 text-white' : 'bg-white border-slate-300'
                  }`}
                >
                  {instruments.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.shortName} ({i.symbol})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={alertCondition}
                    onChange={(e) => setAlertCondition(e.target.value)}
                    className={`px-2 py-1.5 rounded border text-xs ${
                      darkMode ? 'bg-[#080B12] border-slate-700 text-white' : 'bg-white border-slate-300'
                    }`}
                  >
                    <option value="ABOVE">Crosses Above</option>
                    <option value="BELOW">Drops Below</option>
                  </select>
                  <input
                    type="number"
                    step="any"
                    placeholder="Target price"
                    value={alertTarget}
                    onChange={(e) => setAlertTarget(e.target.value)}
                    className={`px-2.5 py-2 sm:py-1.5 rounded border text-base sm:text-xs font-mono-num ${
                      darkMode ? 'bg-[#080B12] border-slate-700 text-white' : 'bg-white border-slate-300'
                    }`}
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-1.5 rounded bg-[#D4AF37] text-[#080B12] text-xs font-bold flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Alert
                </button>
              </form>

              <div className="space-y-2">
                {alerts.length === 0 ? (
                  <p className={`text-xs ${textMuted}`}>No active alerts saved in LocalStorage.</p>
                ) : (
                  alerts.map((a) => (
                    <div key={a.id} className={`p-3 rounded border flex items-center justify-between ${subPanelBg}`}>
                      <div>
                        <div className="text-xs font-bold">{a.name}</div>
                        <div className={`text-[11px] font-mono-num ${textMuted}`}>
                          {a.condition === 'ABOVE' ? '≥' : '≤'} {formatNumber(a.target, 2)}
                        </div>
                      </div>
                      <button
                        onClick={() => setAlerts((prev) => prev.filter((x) => x.id !== a.id))}
                        className="p-1 text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* QUICK SEARCH MODAL (/)                                               */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {showSearchModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowSearchModal(false)}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center pt-20 p-4"
          >
            <motion.div
              initial={{ y: -12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -12, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-lg rounded-md border p-4 shadow-2xl ${panelBg}`}
            >
              <div className="flex items-center gap-2 pb-3 border-b border-slate-800/70">
                <Search className="w-4 h-4 text-[#D4AF37]" />
                <input
                  autoFocus
                  type="text"
                  placeholder="Search Gold, Crude, NIFTY, NASDAQ..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-transparent outline-none text-base sm:text-sm"
                />
                <button onClick={() => setShowSearchModal(false)} className={textMuted}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-3 max-h-72 overflow-y-auto space-y-1">
                {instruments
                  .filter(
                    (i) =>
                      i.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      i.symbol.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((inst) => (
                    <button
                      key={inst.id}
                      onClick={() => {
                        setShowSearchModal(false);
                        setSearchQuery('');
                        openModalFor(inst.id);
                      }}
                      className={`w-full p-2.5 rounded flex items-center justify-between text-left hover:bg-[#D4AF37]/10`}
                    >
                      <div>
                        <div className="text-xs font-bold">{inst.name}</div>
                        <div className={`text-[10px] font-mono-num ${textMuted}`}>{inst.symbol}</div>
                      </div>
                      <span className="font-mono-num text-xs font-bold">{formatNumber(inst.price, inst.decimals)}</span>
                    </button>
                  ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* DATA SOURCES & ARCHITECTURE MODAL                                    */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {showDataSourcesModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowDataSourcesModal(false)}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-md border p-5 shadow-2xl ${panelBg}`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
                  Data Sources & Architecture
                </h3>
                <button onClick={() => setShowDataSourcesModal(false)} className={`p-1.5 rounded border ${subPanelBg}`}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 mb-4">
                {[
                  {
                    name: 'FX Adapter (USD/INR)',
                    status: fxSource === 'LIVE_FRANKFURTER' ? 'Live (Frankfurter API)' : 'Indicative Fallback',
                    live: fxSource === 'LIVE_FRANKFURTER',
                  },
                  { name: 'COMEX Gold Futures', status: 'Indicative / Demo Mode', live: false },
                  { name: 'India Gold (Chennai)', status: 'Indicative Bullion Benchmark', live: false },
                  { name: 'Crude Oil (WTI & Brent)', status: 'Indicative / Delayed Feed', live: false },
                  { name: 'Global Equity Indices', status: 'Indicative / Delayed Feed', live: false },
                  { name: 'Historical Time-Series', status: 'Deterministic Indicative Archive', live: false },
                ].map((ad) => (
                  <div key={ad.name} className={`p-2.5 rounded border flex items-center justify-between text-xs ${subPanelBg}`}>
                    <span className="font-semibold">{ad.name}</span>
                    <span className={ad.live ? 'text-emerald-400 font-semibold' : 'text-amber-400'}>{ad.status}</span>
                  </div>
                ))}
              </div>
              <div className={`p-3 rounded border text-[11px] leading-relaxed flex items-start gap-2 ${subPanelBg} ${textMuted}`}>
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Static GitHub Pages deployments must never embed private API keys in browser JavaScript. To connect
                  paid real-time feeds (Twelve Data, FMP, Finnhub, Metals.dev), route requests through a serverless proxy
                  and configure the endpoint via environment variables.
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* KEYBOARD SHORTCUTS MODAL (?)                                         */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {showShortcutsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowShortcutsModal(false)}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-sm rounded-md border p-5 shadow-2xl ${panelBg}`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                  <Keyboard className="w-4 h-4 text-[#D4AF37]" />
                  Keyboard Shortcuts
                </h3>
                <button onClick={() => setShowShortcutsModal(false)} className={`p-1.5 rounded border ${subPanelBg}`}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 text-xs">
                {[
                  { key: '/', desc: 'Open Quick Instrument Search' },
                  { key: 'C', desc: 'Toggle USD ($) / INR (₹)' },
                  { key: 'T', desc: 'Toggle Dark / Light Theme' },
                  { key: '?', desc: 'Toggle Shortcuts Help' },
                  { key: 'Esc', desc: 'Close Active Modal / Drawer' },
                ].map((s) => (
                  <div key={s.key} className={`p-2 rounded border flex items-center justify-between ${subPanelBg}`}>
                    <span>{s.desc}</span>
                    <kbd className="px-2 py-0.5 rounded bg-[#D4AF37]/20 text-[#F5D061] font-mono-num font-bold">
                      {s.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
