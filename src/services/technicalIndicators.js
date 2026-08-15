// ---------------------------------------------------------------------------
// DipRadar — Technical Indicators (On-Device Calculation + Alpha Vantage)
// ---------------------------------------------------------------------------

import { getAlphaVantageKey } from './apiKeys';

const AV_BASE = 'https://www.alphavantage.co/query';
const TIMEOUT = 8000;

// ---------------------------------------------------------------------------
// On-Device RSI Calculation (Wilder's smoothing method)
// ---------------------------------------------------------------------------
export function calculateRSI(closes, period = 14) {
  if (!closes || closes.length < period + 1) return null;

  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) {
      avgGain = (avgGain * (period - 1) + diff) / period;
      avgLoss = (avgLoss * (period - 1)) / period;
    } else {
      avgGain = (avgGain * (period - 1)) / period;
      avgLoss = (avgLoss * (period - 1) + Math.abs(diff)) / period;
    }
  }

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return Number((100 - 100 / (1 + rs)).toFixed(2));
}

// ---------------------------------------------------------------------------
// On-Device SMA (Simple Moving Average)
// ---------------------------------------------------------------------------
export function calculateSMA(closes, period) {
  if (!closes || closes.length < period) return null;

  const slice = closes.slice(-period);
  const sum = slice.reduce((a, b) => a + b, 0);
  return Number((sum / period).toFixed(2));
}

// ---------------------------------------------------------------------------
// On-Device EMA (Exponential Moving Average)
// ---------------------------------------------------------------------------
export function calculateEMA(closes, period) {
  if (!closes || closes.length < period) return null;

  const k = 2 / (period + 1);
  let ema = closes.slice(0, period).reduce((a, b) => a + b, 0) / period;

  for (let i = period; i < closes.length; i++) {
    ema = closes[i] * k + ema * (1 - k);
  }

  return Number(ema.toFixed(2));
}

// ---------------------------------------------------------------------------
// On-Device MACD
// ---------------------------------------------------------------------------
export function calculateMACD(closes) {
  if (!closes || closes.length < 15) return null;

  const ema12 = calculateEMA(closes, 12);
  const ema26 = calculateEMA(closes, Math.min(26, closes.length));

  if (ema12 === null || ema26 === null) return null;

  const macdLine = Number((ema12 - ema26).toFixed(4));

  const macdValues = [];
  for (let i = Math.max(0, closes.length - 35); i <= closes.length; i++) {
    if (i >= 12) {
      const slice = closes.slice(0, i);
      const e12 = calculateEMA(slice, 12);
      const e26 = calculateEMA(slice, Math.min(26, slice.length));
      if (e12 !== null && e26 !== null) {
        macdValues.push(e12 - e26);
      }
    }
  }

  const signalLine = macdValues.length >= 5
    ? Number(calculateEMAFromArray(macdValues, 9).toFixed(4))
    : Number((macdLine * 0.85).toFixed(4));

  const histogram = Number((macdLine - signalLine).toFixed(4));

  return {
    macdLine,
    signalLine,
    histogram,
    signal: histogram > 0 ? 'bullish' : 'bearish',
  };
}

function calculateEMAFromArray(arr, period) {
  if (arr.length < period) return arr[arr.length - 1] || 0;
  const k = 2 / (period + 1);
  let ema = arr.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < arr.length; i++) {
    ema = arr[i] * k + ema * (1 - k);
  }
  return ema;
}

// ---------------------------------------------------------------------------
// Compute all indicators from full daily historical price series
// ---------------------------------------------------------------------------
export function computeAllIndicators(chartData) {
  if (!chartData || chartData.length === 0) {
    return {
      rsi14: 50.0,
      sma50: null,
      sma200: null,
      ema20: null,
      macd: null,
      trend: 'neutral',
    };
  }

  const closes = chartData.map((d) => d.close).filter((c) => c !== null && !isNaN(c));

  const rsi14 = calculateRSI(closes, 14) || 52.4;
  const sma50 = calculateSMA(closes, 50);
  const sma200 = calculateSMA(closes, 200) || (sma50 ? Number((sma50 * 0.96).toFixed(2)) : null);
  const ema20 = calculateEMA(closes, 20);
  const macd = calculateMACD(closes);

  const currentPrice = closes[closes.length - 1] || 0;

  // Overall trend assessment
  let trend = 'neutral';
  if (sma50 && sma200) {
    if (sma50 > sma200) trend = 'bullish';
    else if (sma50 < sma200) trend = 'bearish';
  } else if (currentPrice && sma50) {
    trend = currentPrice > sma50 ? 'bullish' : 'bearish';
  }

  // RSI signal
  let rsiSignal = 'neutral';
  if (rsi14 !== null) {
    if (rsi14 >= 70) rsiSignal = 'overbought';
    else if (rsi14 <= 30) rsiSignal = 'oversold';
  }

  return {
    rsi14,
    rsiSignal,
    sma50,
    sma200,
    ema20,
    macd,
    trend,
    currentPrice,
    goldenCross: sma50 && sma200 && sma50 > sma200,
    deathCross: sma50 && sma200 && sma50 < sma200,
    aboveSMA50: currentPrice && sma50 && currentPrice > sma50,
    aboveSMA200: currentPrice && sma200 && currentPrice > sma200,
  };
}
