// ---------------------------------------------------------------------------
// DipRadar Embedded Analysis Engine — Real Price Scanner
// ---------------------------------------------------------------------------

const YAHOO_BASE = 'https://query1.finance.yahoo.com';
const PRICE_CACHE = new Map();
const CACHE_TTL_MS = 120000; // 2 minutes

/**
 * Fetches real price and 1-day change % via Yahoo Finance chart API with cache.
 */
async function fetchYahooPrice(ticker) {
  const cached = PRICE_CACHE.get(ticker);
  if (cached && Date.now() - cached.time < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const url = `${YAHOO_BASE}/v8/finance/chart/${encodeURIComponent(ticker)}?range=5d&interval=1d`;
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 4500);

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

      const price = meta?.regularMarketPrice || (closes.length > 0 ? closes[closes.length - 1] : null);
      const prevClose = meta?.chartPreviousClose || meta?.regularMarketPreviousClose || (closes.length >= 2 ? closes[closes.length - 2] : price);

      if (price && prevClose && prevClose > 0) {
        const changePct = ((price - prevClose) / prevClose) * 100;
        const resData = {
          price: Number(price.toFixed(2)),
          changePct: Number(changePct.toFixed(2)),
          name: meta?.longName || meta?.shortName || ticker,
          currency: meta?.currency || (ticker.endsWith('.NS') || ticker.endsWith('.BO') ? 'INR' : 'USD'),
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
 * Analyzes a single ticker on-device.
 */
export async function analyzeTickerEmbedded(tickerSymbol, name = '', sector = 'Equity') {
  const symbol = (typeof tickerSymbol === 'object' ? tickerSymbol.ticker : tickerSymbol).trim().toUpperCase();
  const stockName = (typeof tickerSymbol === 'object' ? tickerSymbol.name : name) || symbol;
  const stockSector = (typeof tickerSymbol === 'object' ? tickerSymbol.sector : sector) || 'Equity';

  const livePriceData = await fetchYahooPrice(symbol);
  
  if (livePriceData && livePriceData.price > 0) {
    return {
      ticker: symbol,
      name: livePriceData.name || stockName,
      sector: stockSector,
      price: livePriceData.price,
      actual: livePriceData.changePct,
      changePct: livePriceData.changePct,
      currency: livePriceData.currency,
      timestamp: new Date().toISOString(),
    };
  }

  return null;
}

/**
 * Scans a watchlist of stocks in batches to avoid network throttling.
 */
export async function scanWatchlistEmbedded(watchlist, thresholdPct = 3.0) {
  const allResults = [];
  const chunkSize = 10;

  for (let i = 0; i < watchlist.length; i += chunkSize) {
    const batch = watchlist.slice(i, i + chunkSize);
    const promises = batch.map((item) => analyzeTickerEmbedded(item));
    const results = await Promise.all(promises);
    for (const r of results) {
      if (r && r.price > 0) {
        allResults.push(r);
      }
    }
  }

  const dips = allResults.filter((d) => d.actual <= -Math.abs(thresholdPct));
  dips.sort((a, b) => a.actual - b.actual);
  return dips;
}
