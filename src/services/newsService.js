// ---------------------------------------------------------------------------
// DipRadar — News & Sentiment Service (Finnhub + Google News RSS fallback)
// ---------------------------------------------------------------------------

import { getFinnhubKey } from './apiKeys';

const FINNHUB_BASE = 'https://finnhub.io/api/v1';
const TIMEOUT = 6000;

// ---------------------------------------------------------------------------
// Finnhub Company News
// ---------------------------------------------------------------------------
export async function fetchCompanyNews(ticker, daysBack = 7) {
  const apiKey = getFinnhubKey();
  if (!apiKey) return [];

  // Finnhub uses plain ticker symbols (no .NS suffix)
  const symbol = ticker.replace('.NS', '').replace('.BO', '');

  const to = new Date().toISOString().split('T')[0];
  const from = new Date(Date.now() - daysBack * 86400000).toISOString().split('T')[0];

  const url = `${FINNHUB_BASE}/company-news?symbol=${encodeURIComponent(symbol)}&from=${from}&to=${to}&token=${apiKey}`;

  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), TIMEOUT);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(id);

    if (res.ok) {
      const articles = await res.json();
      if (Array.isArray(articles)) {
        return articles.slice(0, 20).map(processArticle);
      }
    }
  } catch (e) {
    // Fallback below
  }

  return [];
}

// ---------------------------------------------------------------------------
// Finnhub Market News (general)
// ---------------------------------------------------------------------------
export async function fetchMarketNews(category = 'general') {
  const apiKey = getFinnhubKey();
  if (!apiKey) return [];

  const url = `${FINNHUB_BASE}/news?category=${category}&token=${apiKey}`;

  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), TIMEOUT);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(id);

    if (res.ok) {
      const articles = await res.json();
      if (Array.isArray(articles)) {
        return articles.slice(0, 30).map(processArticle);
      }
    }
  } catch (e) {
    // silent
  }

  return [];
}

// ---------------------------------------------------------------------------
// Process article and compute sentiment
// ---------------------------------------------------------------------------
function processArticle(article) {
  const headline = article.headline || article.title || '';
  const summary = article.summary || article.description || '';
  const sentiment = analyzeSentiment(headline + ' ' + summary);

  return {
    id: article.id || String(article.datetime || Math.random()),
    headline,
    summary,
    source: article.source || '',
    url: article.url || '',
    image: article.image || '',
    datetime: article.datetime ? new Date(article.datetime * 1000).toISOString() : new Date().toISOString(),
    relatedTickers: article.related ? article.related.split(',') : [],
    sentiment: sentiment.label,
    sentimentScore: sentiment.score,
  };
}

// ---------------------------------------------------------------------------
// Keyword-based Sentiment Analyzer
// ---------------------------------------------------------------------------
const POSITIVE_WORDS = [
  'surge', 'rally', 'gain', 'rise', 'beat', 'exceeds', 'record', 'high',
  'upgrade', 'outperform', 'bullish', 'strong', 'growth', 'profit', 'boost',
  'breakthrough', 'innovation', 'success', 'positive', 'optimistic', 'buy',
  'overweight', 'upside', 'momentum', 'recovery', 'expansion', 'soar',
  'dividend', 'improve', 'accelerate', 'robust', 'exceed', 'revenue growth',
  'market share', 'approval', 'launch', 'partnership', 'milestone',
];

const NEGATIVE_WORDS = [
  'crash', 'plunge', 'drop', 'fall', 'decline', 'miss', 'loss', 'cut',
  'downgrade', 'underperform', 'bearish', 'weak', 'slump', 'tumble',
  'warning', 'risk', 'lawsuit', 'investigation', 'recall', 'fraud',
  'bankruptcy', 'default', 'layoff', 'restructuring', 'sell', 'underweight',
  'downside', 'recession', 'inflation', 'contraction', 'deficit', 'debt',
  'penalty', 'fine', 'scandal', 'concern', 'worry', 'trouble', 'crisis',
  'disappointing', 'headwind', 'pressure', 'resign', 'delay',
];

function analyzeSentiment(text) {
  const lower = text.toLowerCase();
  let score = 0;

  POSITIVE_WORDS.forEach((w) => {
    if (lower.includes(w)) score += 1;
  });

  NEGATIVE_WORDS.forEach((w) => {
    if (lower.includes(w)) score -= 1;
  });

  let label = 'neutral';
  if (score >= 2) label = 'positive';
  else if (score <= -2) label = 'negative';
  else if (score === 1) label = 'slightly_positive';
  else if (score === -1) label = 'slightly_negative';

  return { score, label };
}

// ---------------------------------------------------------------------------
// Aggregate news for multiple tickers
// ---------------------------------------------------------------------------
export async function fetchNewsForWatchlist(tickers, maxPerTicker = 5) {
  const allNews = [];
  const seen = new Set();

  // Fetch in batches of 5 to avoid rate limits
  for (let i = 0; i < tickers.length; i += 5) {
    const batch = tickers.slice(i, i + 5);
    const promises = batch.map((t) => fetchCompanyNews(t, 3));
    const results = await Promise.all(promises);

    results.forEach((articles, idx) => {
      articles.slice(0, maxPerTicker).forEach((a) => {
        if (!seen.has(a.url)) {
          seen.add(a.url);
          allNews.push({ ...a, ticker: batch[idx] });
        }
      });
    });

    // Rate limit: pause 500ms between batches
    if (i + 5 < tickers.length) {
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  // Sort by datetime descending
  allNews.sort((a, b) => new Date(b.datetime) - new Date(a.datetime));
  return allNews;
}
