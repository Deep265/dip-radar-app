// ---------------------------------------------------------------------------
// DipRadar — News Screen (Market + Company News with Sentiment)
// ---------------------------------------------------------------------------

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { colors } from '../theme/theme';
import { fetchMarketNews, fetchNewsForWatchlist } from '../services/newsService';
import SentimentBadge from '../components/SentimentBadge';

const FILTERS = [
  { key: 'all', label: 'All News' },
  { key: 'positive', label: '🟢 Bullish' },
  { key: 'negative', label: '🔴 Bearish' },
  { key: 'neutral', label: '⚪ Neutral' },
];

export default function NewsScreen({ watchlist = [] }) {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');
  const [source, setSource] = useState('market'); // 'market' or 'watchlist'

  const loadNews = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      let articles;
      if (source === 'watchlist' && watchlist.length > 0) {
        const tickers = watchlist.map((s) => (typeof s === 'object' ? s.ticker : s));
        articles = await fetchNewsForWatchlist(tickers.slice(0, 10), 3);
      } else {
        articles = await fetchMarketNews('general');
      }
      setNews(articles || []);
    } catch (e) {
      setNews([]);
    }
    setLoading(false);
    setRefreshing(false);
  }, [source, watchlist]);

  useEffect(() => {
    loadNews();
  }, [loadNews]);

  const onRefresh = () => {
    setRefreshing(true);
    loadNews(true);
  };

  const filteredNews = news.filter((a) => {
    if (filter === 'all') return true;
    if (filter === 'positive') return a.sentiment === 'positive' || a.sentiment === 'slightly_positive';
    if (filter === 'negative') return a.sentiment === 'negative' || a.sentiment === 'slightly_negative';
    if (filter === 'neutral') return a.sentiment === 'neutral';
    return true;
  });

  // Sentiment summary
  const sentimentCounts = news.reduce(
    (acc, a) => {
      if (a.sentiment === 'positive' || a.sentiment === 'slightly_positive') acc.positive++;
      else if (a.sentiment === 'negative' || a.sentiment === 'slightly_negative') acc.negative++;
      else acc.neutral++;
      return acc;
    },
    { positive: 0, negative: 0, neutral: 0 }
  );

  return (
    <ScrollView
      style={styles.wrap}
      contentContainerStyle={{ padding: 16, paddingBottom: 30 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.amber} />
      }
    >
      {/* Source Toggle */}
      <View style={styles.sourceRow}>
        <TouchableOpacity
          style={[styles.sourceBtn, source === 'market' && styles.sourceBtnActive]}
          onPress={() => setSource('market')}
        >
          <Text style={[styles.sourceText, source === 'market' && styles.sourceTextActive]}>
            🌐 Market News
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sourceBtn, source === 'watchlist' && styles.sourceBtnActive]}
          onPress={() => setSource('watchlist')}
        >
          <Text style={[styles.sourceText, source === 'watchlist' && styles.sourceTextActive]}>
            📋 Watchlist News
          </Text>
        </TouchableOpacity>
      </View>

      {/* Sentiment Summary */}
      <View style={styles.sentimentSummary}>
        <SentimentCard emoji="🟢" count={sentimentCounts.positive} label="Bullish" color={colors.green} />
        <SentimentCard emoji="🔴" count={sentimentCounts.negative} label="Bearish" color={colors.red} />
        <SentimentCard emoji="⚪" count={sentimentCounts.neutral} label="Neutral" color={colors.textDim} />
      </View>

      {/* Filter Row */}
      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterChip, filter === f.key && styles.filterChipActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={colors.amber} />
          <Text style={styles.loadingText}>Fetching latest news...</Text>
        </View>
      ) : filteredNews.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No news matching filter</Text>
        </View>
      ) : (
        filteredNews.map((article, i) => (
          <TouchableOpacity
            key={article.id || i}
            style={styles.newsCard}
            onPress={() => article.url && Linking.openURL(article.url)}
            activeOpacity={0.7}
          >
            <View style={styles.newsHeader}>
              <SentimentBadge sentiment={article.sentiment} />
              {article.ticker && (
                <View style={styles.tickerBadge}>
                  <Text style={styles.tickerBadgeText}>{article.ticker}</Text>
                </View>
              )}
              <Text style={styles.newsDate}>
                {new Date(article.datetime).toLocaleDateString()}
              </Text>
            </View>

            <Text style={styles.newsHeadline} numberOfLines={3}>
              {article.headline}
            </Text>

            {article.summary ? (
              <Text style={styles.newsSummary} numberOfLines={3}>
                {article.summary}
              </Text>
            ) : null}

            <View style={styles.newsFooter}>
              <Text style={styles.newsSource}>{article.source}</Text>
              <Text style={styles.readMore}>Read →</Text>
            </View>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

function SentimentCard({ emoji, count, label, color }) {
  return (
    <View style={styles.sentimentCard}>
      <Text style={{ fontSize: 14 }}>{emoji}</Text>
      <Text style={[styles.sentimentCount, { color }]}>{count}</Text>
      <Text style={styles.sentimentLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  sourceRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  sourceBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
  },
  sourceBtnActive: {
    backgroundColor: colors.surface2,
    borderColor: colors.amber,
  },
  sourceText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textFaint,
  },
  sourceTextActive: {
    color: colors.amber,
    fontWeight: '700',
  },
  sentimentSummary: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  sentimentCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  sentimentCount: {
    fontFamily: 'monospace',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  sentimentLabel: {
    fontSize: 9.5,
    color: colors.textFaint,
    marginTop: 1,
    fontWeight: '600',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 14,
  },
  filterChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
  },
  filterChipActive: {
    backgroundColor: colors.surface2,
    borderColor: colors.amber,
  },
  filterText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textFaint,
  },
  filterTextActive: {
    color: colors.amber,
    fontWeight: '700',
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    color: colors.textFaint,
    fontSize: 12,
    marginTop: 10,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: colors.textFaint,
    fontSize: 13,
  },
  newsCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  newsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  tickerBadge: {
    backgroundColor: 'rgba(245,166,35,0.15)',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  tickerBadgeText: {
    fontFamily: 'monospace',
    fontSize: 9.5,
    fontWeight: '700',
    color: colors.amber,
  },
  newsDate: {
    fontSize: 10,
    color: colors.textFaint,
    marginLeft: 'auto',
  },
  newsHeadline: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 18,
  },
  newsSummary: {
    fontSize: 11.5,
    color: colors.textDim,
    marginTop: 4,
    lineHeight: 16,
  },
  newsFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  newsSource: {
    fontSize: 10,
    color: colors.textFaint,
    fontWeight: '600',
  },
  readMore: {
    fontSize: 11,
    color: colors.amber,
    fontWeight: '700',
  },
});
