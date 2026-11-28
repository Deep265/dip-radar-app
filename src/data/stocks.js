// ---------------------------------------------------------------------------
// DipRadar Data Layer — Supports Standalone Embedded Mode + Python API Mode
// ---------------------------------------------------------------------------

import { scanWatchlistEmbedded } from '../services/embeddedAnalyzer';
import { sendEmailAlertDirect } from '../services/emailService';

// ═══════════════════════════════════════════════════════════════════════════
// Default Watchlist: Top 30 US + Top 20 Indian Stocks (No hardcoded beta)
// ═══════════════════════════════════════════════════════════════════════════
export const DEFAULT_STOCKS = [
  // ── US Stocks (Top 30) ──
  { ticker: 'AAPL', name: 'Apple Inc.', sector: 'Technology' },
  { ticker: 'MSFT', name: 'Microsoft Corp', sector: 'Technology' },
  { ticker: 'NVDA', name: 'NVIDIA Corp', sector: 'Technology' },
  { ticker: 'AMZN', name: 'Amazon.com Inc', sector: 'Consumer' },
  { ticker: 'GOOGL', name: 'Alphabet Inc', sector: 'Technology' },
  { ticker: 'META', name: 'Meta Platforms', sector: 'Technology' },
  { ticker: 'TSLA', name: 'Tesla Inc.', sector: 'Industrials' },
  { ticker: 'BRK-B', name: 'Berkshire Hathaway', sector: 'Financials' },
  { ticker: 'JPM', name: 'JPMorgan Chase', sector: 'Financials' },
  { ticker: 'V', name: 'Visa Inc.', sector: 'Financials' },
  { ticker: 'UNH', name: 'UnitedHealth Group', sector: 'Healthcare' },
  { ticker: 'JNJ', name: 'Johnson & Johnson', sector: 'Healthcare' },
  { ticker: 'WMT', name: 'Walmart Inc.', sector: 'Consumer' },
  { ticker: 'PG', name: 'Procter & Gamble', sector: 'Consumer' },
  { ticker: 'MA', name: 'Mastercard Inc', sector: 'Financials' },
  { ticker: 'HD', name: 'Home Depot', sector: 'Consumer' },
  { ticker: 'XOM', name: 'Exxon Mobil', sector: 'Energy' },
  { ticker: 'CVX', name: 'Chevron Corp', sector: 'Energy' },
  { ticker: 'ABBV', name: 'AbbVie Inc.', sector: 'Healthcare' },
  { ticker: 'MRK', name: 'Merck & Co.', sector: 'Healthcare' },
  { ticker: 'KO', name: 'Coca-Cola Co', sector: 'Consumer' },
  { ticker: 'PEP', name: 'PepsiCo Inc.', sector: 'Consumer' },
  { ticker: 'COST', name: 'Costco Wholesale', sector: 'Consumer' },
  { ticker: 'AVGO', name: 'Broadcom Inc.', sector: 'Technology' },
  { ticker: 'LLY', name: 'Eli Lilly & Co', sector: 'Healthcare' },
  { ticker: 'CRM', name: 'Salesforce Inc.', sector: 'Technology' },
  { ticker: 'NFLX', name: 'Netflix Inc.', sector: 'Telecom' },
  { ticker: 'AMD', name: 'AMD Inc.', sector: 'Technology' },
  { ticker: 'ORCL', name: 'Oracle Corp', sector: 'Technology' },
  { ticker: 'INTC', name: 'Intel Corp', sector: 'Technology' },

  // ── Indian Stocks (Top 20) ──
  { ticker: 'RELIANCE.NS', name: 'Reliance Industries', sector: 'Energy' },
  { ticker: 'TCS.NS', name: 'Tata Consultancy', sector: 'Technology' },
  { ticker: 'HDFCBANK.NS', name: 'HDFC Bank', sector: 'Financials' },
  { ticker: 'INFY.NS', name: 'Infosys Ltd', sector: 'Technology' },
  { ticker: 'ICICIBANK.NS', name: 'ICICI Bank', sector: 'Financials' },
  { ticker: 'HINDUNILVR.NS', name: 'Hindustan Unilever', sector: 'Consumer' },
  { ticker: 'SBIN.NS', name: 'State Bank of India', sector: 'Financials' },
  { ticker: 'BHARTIARTL.NS', name: 'Bharti Airtel', sector: 'Telecom' },
  { ticker: 'ITC.NS', name: 'ITC Ltd', sector: 'Consumer' },
  { ticker: 'KOTAKBANK.NS', name: 'Kotak Mahindra Bank', sector: 'Financials' },
  { ticker: 'LT.NS', name: 'Larsen & Toubro', sector: 'Industrials' },
  { ticker: 'HCLTECH.NS', name: 'HCL Technologies', sector: 'Technology' },
  { ticker: 'AXISBANK.NS', name: 'Axis Bank', sector: 'Financials' },
  { ticker: 'ASIANPAINT.NS', name: 'Asian Paints', sector: 'Consumer' },
  { ticker: 'MARUTI.NS', name: 'Maruti Suzuki', sector: 'Industrials' },
  { ticker: 'SUNPHARMA.NS', name: 'Sun Pharma', sector: 'Healthcare' },
  { ticker: 'TATAMOTORS.NS', name: 'Tata Motors', sector: 'Industrials' },
  { ticker: 'TITAN.NS', name: 'Titan Company', sector: 'Consumer' },
  { ticker: 'BAJFINANCE.NS', name: 'Bajaj Finance', sector: 'Financials' },
  { ticker: 'WIPRO.NS', name: 'Wipro Ltd', sector: 'Technology' },
];

let ENGINE_MODE = 'embedded'; // 'embedded' (on-device) or 'server' (python backend)
let BACKEND_URL = 'http://localhost:8000';
let RESEND_API_KEY = '';
let WEBHOOK_URL = '';

export function setEngineMode(mode) {
  ENGINE_MODE = mode;
}

export function getEngineMode() {
  return ENGINE_MODE;
}

export function setBackendUrl(url) {
  if (url) BACKEND_URL = url.replace(/\/+$/, '');
}

export function getBackendUrl() {
  return BACKEND_URL;
}

export function setApiKeys({ resendApiKey, webhookUrl }) {
  if (resendApiKey !== undefined) RESEND_API_KEY = resendApiKey;
  if (webhookUrl !== undefined) WEBHOOK_URL = webhookUrl;
}

/**
 * Fetches latest dip moves.
 */
export async function fetchLatestMoves(watchlistStocks, thresholdPct) {
  if (ENGINE_MODE === 'embedded') {
    return await scanWatchlistEmbedded(watchlistStocks, thresholdPct);
  }

  // Python Backend API Mode
  try {
    const tickersStr = watchlistStocks.map((s) => s.ticker).join(',');
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(`${BACKEND_URL}/api/dips?threshold=${thresholdPct}&tickers=${encodeURIComponent(tickersStr)}`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && data.dips) {
        return data.dips;
      }
    }
  } catch (err) {
    // Fallback
  }

  return await scanWatchlistEmbedded(watchlistStocks, thresholdPct);
}

/**
 * Registers user email address for alerts.
 */
export async function registerSubscriberEmail(email, threshold, muteMarket) {
  if (ENGINE_MODE === 'server') {
    try {
      const res = await fetch(`${BACKEND_URL}/api/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          threshold,
          mute_market: muteMarket,
          email_enabled: true,
        }),
      });
      return await res.json();
    } catch (err) {
      // Fallback below
    }
  }
  return { message: `Embedded Mode: Registered ${email} for on-device alerts!` };
}

/**
 * Triggers an immediate test dip email alert.
 */
export async function triggerTestAlert(recipientEmail, threshold, customWatchlist = null) {
  const listToScan = customWatchlist && customWatchlist.length > 0 ? customWatchlist : DEFAULT_STOCKS;
  const dips = await scanWatchlistEmbedded(listToScan, threshold);

  if (ENGINE_MODE === 'server') {
    try {
      const res = await fetch(`${BACKEND_URL}/api/trigger-alerts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient_email: recipientEmail,
          threshold: threshold,
        }),
      });
      const data = await res.json();
      if (data.status === 'triggered') return data;
    } catch (err) {
      // Fallback
    }
  }

  // Embedded client-side email dispatch
  const res = await sendEmailAlertDirect({
    recipientEmail,
    dips,
    thresholdPct: threshold,
    providerConfig: {
      apiKey: RESEND_API_KEY,
      webhookUrl: WEBHOOK_URL,
      provider: RESEND_API_KEY ? 'resend' : 'webhook',
    },
  });

  return {
    status: 'triggered',
    dips_found: dips.length,
    message: res.message || `Dispatched on-device alert for ${dips.length} dips to ${recipientEmail}`,
  };
}
