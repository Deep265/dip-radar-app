// ---------------------------------------------------------------------------
// DipRadar — Centralized API Key Management
// ---------------------------------------------------------------------------

let FINNHUB_API_KEY = 'da0c0mhr01qh1nomo8cgda0c0mhr01qh1nomo8d0';
let ALPHA_VANTAGE_API_KEY = 'K6RI1JQM9QAJF8GR';

export function setFinnhubKey(key) {
  if (key) FINNHUB_API_KEY = key;
}

export function getFinnhubKey() {
  return FINNHUB_API_KEY;
}

export function setAlphaVantageKey(key) {
  if (key) ALPHA_VANTAGE_API_KEY = key;
}

export function getAlphaVantageKey() {
  return ALPHA_VANTAGE_API_KEY;
}
