// ---------------------------------------------------------------------------
// DipRadar — Market Scanner Service
// Scans across 480+ top universe stocks & Yahoo Finance screener
// ---------------------------------------------------------------------------

import { getUniverseStocks } from '../data/allMarketUniverse.js';

const YAHOO_BASE = 'https://query1.finance.yahoo.com';
const YAHOO_SCREENER_URL = 'https://query2.finance.yahoo.com/v1/finance/screener';
const YAHOO_CRUMB_URL = 'https://query2.finance.yahoo.com/v1/test/getcrumb';
const TIMEOUT = 8000;

// Price cache (3 minutes TTL)
const PRICE_CACHE = new Map();
const CACHE_TTL_MS = 180000;

// Results cache
let resultsCache = { data: null, time: 0, region: null, sector: null, threshold: null };
const RESULTS_CACHE_TTL = 120000;

// Cached crumb + cookie
let cachedCrumb = null;
let cachedCookie = null;
let crumbTimestamp = 0;
const CRUMB_TTL = 3600000; // 1 hour

/**
 * Fetches the Yahoo Finance crumb + cookie.
 */
async function fetchCrumb() {
  if (cachedCrumb && cachedCookie && (Date.now() - crumbTimestamp) < CRUMB_TTL) {
    return { crumb: cachedCrumb, cookie: cachedCookie };
  }

  try {
    const initRes = await fetch('https://fc.yahoo.com', {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
    });
    
    const setCookie = initRes.headers.get('set-cookie') || '';
    const cookie = setCookie.split(';')[0] || '';

    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), TIMEOUT);
    
    const crumbRes = await fetch(YAHOO_CRUMB_URL, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Cookie': cookie,
      },
    });
    clearTimeout(id);

    if (crumbRes.ok) {
      const crumb = await crumbRes.text();
      if (crumb && crumb.length > 0 && crumb.length < 50) {
        cachedCrumb = crumb.trim();
        cachedCookie = cookie;
        crumbTimestamp = Date.now();
        return { crumb: cachedCrumb, cookie: cachedCookie };
      }
    }
  } catch (e) {
    // Silent
  }

  return null;
}

/**
 * Fetches live price & day change % for a single ticker via Yahoo Finance v8 chart.
 */
export async function fetchLivePrice(ticker) {
  const cached = PRICE_CACHE.get(ticker);
  if (cached && Date.now() - cached.time < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const url = `${YAHOO_BASE}/v8/finance/chart/${encodeURIComponent(ticker)}?range=2d&interval=1d`;
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
    });
    clearTimeout(id);

    if (res.ok) {
      const data = await res.json();
      const result = data?.chart?.result?.[0];
      const meta = result?.meta;
      const closes = (result?.indicators?.quote?.[0]?.close || []).filter((c) => c !== null && !isNaN(c));

      const rawPrice = meta?.regularMarketPrice || (closes.length > 0 ? closes[closes.length - 1] : null);
      const prevClose = meta?.chartPreviousClose || meta?.regularMarketPreviousClose || (closes.length >= 2 ? closes[closes.length - 2] : rawPrice);

      if (rawPrice && rawPrice > 0) {
        const changePct = prevClose && prevClose > 0 ? ((rawPrice - prevClose) / prevClose) * 100 : 0;
        const resData = {
          price: Number(rawPrice.toFixed(2)),
          changePct: Number(changePct.toFixed(2)),
          currency: meta?.currency || (ticker.endsWith('.NS') || ticker.endsWith('.BO') ? 'INR' : 'USD'),
          exchange: meta?.exchangeName || '',
          longName: meta?.longName || meta?.shortName || ticker,
        };
        PRICE_CACHE.set(ticker, { time: Date.now(), data: resData });
        return resData;
      }
    }
  } catch (e) {
    if (cached) return cached.data;
  }
  return null;
}

/**
 * Scans a batch of stocks concurrently with controlled concurrency.
 */
async function scanUniverseBatch(stocks, thresholdPct) {
  const dips = [];
  const chunkSize = 12;

  for (let i = 0; i < stocks.length; i += chunkSize) {
    const chunk = stocks.slice(i, i + chunkSize);
    const promises = chunk.map(async (stock) => {
      const live = await fetchLivePrice(stock.ticker);
      if (live && live.price > 0) {
        if (live.changePct <= -Math.abs(thresholdPct)) {
          return {
            ticker: stock.ticker,
            name: stock.name || live.longName || stock.ticker,
            sector: stock.sector || 'Equity',
            price: live.price,
            actual: live.changePct,
            changePct: live.changePct,
            currency: live.currency,
            region: stock.region,
            timestamp: new Date().toISOString(),
          };
        }
      }
      return null;
    });

    const results = await Promise.all(promises);
    for (const r of results) {
      if (r) dips.push(r);
    }
  }

  return dips;
}

/**
 * Scans Yahoo Screener with market cap filter (> $1B) to avoid sub-penny OTC junk.
 */
async function scanScreenerAPI(thresholdPct, region, sector) {
  const auth = await fetchCrumb();
  if (!auth) return [];

  const regions = region === 'both' ? ['us', 'in'] : [region];
  const allDips = [];

  for (const reg of regions) {
    try {
      const operands = [
        { operator: 'EQ', operands: ['region', reg] },
        { operator: 'LT', operands: ['percentchange', -Math.abs(thresholdPct)] },
        { operator: 'GT', operands: ['intradaymarketcap', 1000000000] }, // Market Cap > $1B only (eliminates penny stocks!)
      ];

      const payload = {
        size: 100,
        offset: 0,
        sortField: 'percentchange',
        sortType: 'ASC',
        quoteType: 'EQUITY',
        query: { operator: 'AND', operands },
        userId: '',
        userIdType: 'guid',
      };

      const url = `${YAHOO_SCREENER_URL}?crumb=${encodeURIComponent(auth.crumb)}&lang=en-US&region=${reg.toUpperCase()}&formatted=false&corsDomain=finance.yahoo.com`;
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), TIMEOUT);

      const res = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Content-Type': 'application/json',
          'Cookie': auth.cookie,
        },
        body: JSON.stringify(payload),
      });
      clearTimeout(id);

      if (res.ok) {
        const data = await res.json();
        const quotes = data?.finance?.result?.[0]?.quotes || [];

        for (const q of quotes) {
          const rawPrice = q.regularMarketPrice || q.price || (q.regularMarketPreviousClose && q.regularMarketChange ? q.regularMarketPreviousClose + q.regularMarketChange : null);
          const changePct = q.regularMarketChangePercent || q.percentchange || 0;

          // Reject sub-penny OTC stocks or 0 prices
          if (!rawPrice || rawPrice <= 0.05) continue;
          if (changePct >= -Math.abs(thresholdPct)) continue;

          allDips.push({
            ticker: q.symbol || '',
            name: q.longName || q.shortName || q.symbol || '',
            sector: q.sector || q.industry || 'Equity',
            price: Number(rawPrice.toFixed(2)),
            actual: Number(changePct.toFixed(2)),
            changePct: Number(changePct.toFixed(2)),
            volume: q.regularMarketVolume || 0,
            marketCap: q.marketCap || 0,
            currency: q.currency || (reg === 'in' ? 'INR' : 'USD'),
            region: reg,
            timestamp: new Date().toISOString(),
          });
        }
      }
    } catch (e) {
      // Ignore
    }
  }

  return allDips;
}

/**
 * Main Scanner: Scans both Universe and live screener for dips matching threshold, region, and sector.
 */
export async function scanMarketForDips(thresholdPct = 3, region = 'both', sector = 'All Sectors') {
  // Check cache
  if (
    resultsCache.data &&
    resultsCache.region === region &&
    resultsCache.sector === sector &&
    resultsCache.threshold === thresholdPct &&
    (Date.now() - resultsCache.time) < RESULTS_CACHE_TTL
  ) {
    return resultsCache.data;
  }

  const targetUniverse = getUniverseStocks(region, sector);
  
  // 1. Scan our 480+ curated stocks universe
  const universeDips = await scanUniverseBatch(targetUniverse, thresholdPct);

  // 2. Also try screener API for broader market dips
  const screenerDips = await scanScreenerAPI(thresholdPct, region, sector);

  // 3. Merge & Deduplicate by ticker
  const dipMap = new Map();
  for (const d of universeDips) {
    dipMap.set(d.ticker, d);
  }
  for (const d of screenerDips) {
    if (!dipMap.has(d.ticker)) {
      if (sector === 'All Sectors' || d.sector.toLowerCase().includes(sector.toLowerCase())) {
        dipMap.set(d.ticker, d);
      }
    }
  }

  const allDips = Array.from(dipMap.values());
  allDips.sort((a, b) => a.actual - b.actual);

  // Cache results
  resultsCache = { data: allDips, time: Date.now(), region, sector, threshold: thresholdPct };

  return allDips;
}

/**
 * Clears the scanner cache.
 */
export function clearScannerCache() {
  resultsCache = { data: null, time: 0, region: null, sector: null, threshold: null };
  PRICE_CACHE.clear();
}
