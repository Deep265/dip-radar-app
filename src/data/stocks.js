// ---------------------------------------------------------------------------
// DipRadar Data Layer — Supports Standalone Embedded Mode + Python API Mode
// ---------------------------------------------------------------------------

import { scanWatchlistEmbedded } from '../services/embeddedAnalyzer';
import { sendEmailAlertDirect } from '../services/emailService';

// ═══════════════════════════════════════════════════════════════════════════
// Default Watchlist: Top 30 US + Top 20 Indian Stocks
// ═══════════════════════════════════════════════════════════════════════════
export const DEFAULT_STOCKS = [
  // ── US Stocks (Top 30) ──
  { ticker: 'AAPL', name: 'Apple Inc.', beta: 1.02, sector: 'Technology' },
  { ticker: 'MSFT', name: 'Microsoft Corp', beta: 0.95, sector: 'Technology' },
  { ticker: 'NVDA', name: 'NVIDIA Corp', beta: 1.75, sector: 'Semiconductors' },
  { ticker: 'AMZN', name: 'Amazon.com Inc', beta: 1.15, sector: 'Consumer' },
  { ticker: 'GOOGL', name: 'Alphabet Inc', beta: 1.05, sector: 'Technology' },
  { ticker: 'META', name: 'Meta Platforms', beta: 1.25, sector: 'Technology' },
  { ticker: 'TSLA', name: 'Tesla Inc.', beta: 2.10, sector: 'Auto' },
  { ticker: 'BRK-B', name: 'Berkshire Hathaway', beta: 0.55, sector: 'Financial' },
  { ticker: 'JPM', name: 'JPMorgan Chase', beta: 1.10, sector: 'Banking' },
  { ticker: 'V', name: 'Visa Inc.', beta: 0.95, sector: 'Financial' },
  { ticker: 'UNH', name: 'UnitedHealth Group', beta: 0.75, sector: 'Healthcare' },
  { ticker: 'JNJ', name: 'Johnson & Johnson', beta: 0.55, sector: 'Healthcare' },
  { ticker: 'WMT', name: 'Walmart Inc.', beta: 0.50, sector: 'Retail' },
  { ticker: 'PG', name: 'Procter & Gamble', beta: 0.45, sector: 'Consumer' },
  { ticker: 'MA', name: 'Mastercard Inc', beta: 1.05, sector: 'Financial' },
  { ticker: 'HD', name: 'Home Depot', beta: 1.00, sector: 'Retail' },
  { ticker: 'XOM', name: 'Exxon Mobil', beta: 0.85, sector: 'Energy' },
  { ticker: 'CVX', name: 'Chevron Corp', beta: 0.90, sector: 'Energy' },
  { ticker: 'ABBV', name: 'AbbVie Inc.', beta: 0.70, sector: 'Pharma' },
  { ticker: 'MRK', name: 'Merck & Co.', beta: 0.50, sector: 'Pharma' },
  { ticker: 'KO', name: 'Coca-Cola Co', beta: 0.60, sector: 'Consumer' },
  { ticker: 'PEP', name: 'PepsiCo Inc.', beta: 0.60, sector: 'Consumer' },
  { ticker: 'COST', name: 'Costco Wholesale', beta: 0.75, sector: 'Retail' },
  { ticker: 'AVGO', name: 'Broadcom Inc.', beta: 1.30, sector: 'Semiconductors' },
  { ticker: 'LLY', name: 'Eli Lilly & Co', beta: 0.60, sector: 'Pharma' },
  { ticker: 'CRM', name: 'Salesforce Inc.', beta: 1.20, sector: 'Technology' },
  { ticker: 'NFLX', name: 'Netflix Inc.', beta: 1.40, sector: 'Entertainment' },
  { ticker: 'AMD', name: 'AMD Inc.', beta: 1.65, sector: 'Semiconductors' },
  { ticker: 'ORCL', name: 'Oracle Corp', beta: 1.05, sector: 'Technology' },
  { ticker: 'INTC', name: 'Intel Corp', beta: 1.00, sector: 'Semiconductors' },

  // ── Indian Stocks (Top 20) ──
  { ticker: 'RELIANCE.NS', name: 'Reliance Industries', beta: 0.92, sector: 'Energy' },
  { ticker: 'TCS.NS', name: 'Tata Consultancy', beta: 0.65, sector: 'IT Services' },
  { ticker: 'HDFCBANK.NS', name: 'HDFC Bank', beta: 1.05, sector: 'Banking' },
  { ticker: 'INFY.NS', name: 'Infosys Ltd', beta: 0.78, sector: 'IT Services' },
  { ticker: 'ICICIBANK.NS', name: 'ICICI Bank', beta: 1.10, sector: 'Banking' },
  { ticker: 'HINDUNILVR.NS', name: 'Hindustan Unilever', beta: 0.45, sector: 'FMCG' },
  { ticker: 'SBIN.NS', name: 'State Bank of India', beta: 1.25, sector: 'Banking' },
  { ticker: 'BHARTIARTL.NS', name: 'Bharti Airtel', beta: 0.80, sector: 'Telecom' },
  { ticker: 'ITC.NS', name: 'ITC Ltd', beta: 0.50, sector: 'FMCG' },
  { ticker: 'KOTAKBANK.NS', name: 'Kotak Mahindra Bank', beta: 0.95, sector: 'Banking' },
  { ticker: 'LT.NS', name: 'Larsen & Toubro', beta: 1.15, sector: 'Infrastructure' },
  { ticker: 'HCLTECH.NS', name: 'HCL Technologies', beta: 0.72, sector: 'IT Services' },
  { ticker: 'AXISBANK.NS', name: 'Axis Bank', beta: 1.20, sector: 'Banking' },
  { ticker: 'ASIANPAINT.NS', name: 'Asian Paints', beta: 0.68, sector: 'Consumer' },
  { ticker: 'MARUTI.NS', name: 'Maruti Suzuki', beta: 0.85, sector: 'Auto' },
  { ticker: 'SUNPHARMA.NS', name: 'Sun Pharma', beta: 0.55, sector: 'Pharma' },
  { ticker: 'TATAMOTORS.NS', name: 'Tata Motors', beta: 1.35, sector: 'Auto' },
  { ticker: 'TITAN.NS', name: 'Titan Company', beta: 0.90, sector: 'Consumer' },
  { ticker: 'BAJFINANCE.NS', name: 'Bajaj Finance', beta: 1.30, sector: 'Financial' },
  { ticker: 'WIPRO.NS', name: 'Wipro Ltd', beta: 0.70, sector: 'IT Services' },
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
 * Uses Embedded On-Device Engine by default; falls back to Python server or simulation.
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
    // Fallback to embedded engine if backend offline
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
export async function triggerTestAlert(recipientEmail, threshold) {
  const dips = await scanWatchlistEmbedded(DEFAULT_STOCKS, threshold);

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
      // Fallback below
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

export function badgeLabel(cls) {
  if (cls === 'market') return 'Market-wide (Temporary Dip)';
  if (cls === 'company') return 'Company-specific (Genuine Issue)';
  return 'Mixed Sector Signal';
}
