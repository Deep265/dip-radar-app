// ---------------------------------------------------------------------------
// DipRadar — Stock Detail Screen (IndMoney-style comprehensive view)
// ---------------------------------------------------------------------------

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Linking,
  RefreshControl,
} from 'react-native';
import { colors } from '../theme/theme';
import { fetchQuoteSummary, fetchChartData } from '../services/stockDataService';
import { fetchCompanyNews } from '../services/newsService';
import { computeAllIndicators } from '../services/technicalIndicators';
import PriceChart from '../components/PriceChart';
import FinancialChart from '../components/FinancialChart';
import SentimentBadge from '../components/SentimentBadge';
import IndicatorGauge from '../components/IndicatorGauge';
import { MaterialIcons } from '@expo/vector-icons';

function fmt(num, decimals = 2) {
  if (num === null || num === undefined) return '—';
  return Number(num).toFixed(decimals);
}

function fmtLarge(num) {
  if (num === null || num === undefined) return '—';
  const abs = Math.abs(num);
  if (abs >= 1e12) return `${(num / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${(num / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${(num / 1e3).toFixed(1)}K`;
  return num.toFixed(0);
}

function fmtPct(num) {
  if (num === null || num === undefined) return '—';
  return `${(num * 100).toFixed(1)}%`;
}

export default function StockDetailScreen({ ticker, name, onBack }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState(null);
  const [chart, setChart] = useState([]);
  const [chartRange, setChartRange] = useState('1mo');
  const [chartLoading, setChartLoading] = useState(false);
  const [news, setNews] = useState([]);
  const [indicators, setIndicators] = useState(null);
  const [expandedSection, setExpandedSection] = useState({});

  const toggleSection = (section) => {
    setExpandedSection((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const loadData = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);

    try {
      const [summaryData, chartData, newsData] = await Promise.all([
        fetchQuoteSummary(ticker),
        fetchChartData(ticker, '1mo', '1d'),
        fetchCompanyNews(ticker),
      ]);

      setSummary(summaryData);
      setChart(chartData);
      setNews(newsData);

      const indicatorData = summaryData?.fullChartData || chartData;
      if (indicatorData && indicatorData.length > 0) {
        setIndicators(computeAllIndicators(indicatorData));
      }
    } catch (e) {
      // silent
    }

    setLoading(false);
    setRefreshing(false);
  }, [ticker]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRangeChange = async (rangeConfig) => {
    setChartRange(rangeConfig.key);
    setChartLoading(true);
    const data = await fetchChartData(ticker, rangeConfig.range, rangeConfig.interval);
    setChart(data);
    setChartLoading(false);
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData(true);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <MaterialIcons name="arrow-back" size={22} color={colors.amber} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <ActivityIndicator size="large" color={colors.amber} style={{ marginTop: 60 }} />
        <Text style={styles.loadingText}>Loading {ticker} data...</Text>
      </View>
    );
  }

  const price = summary?.price || {};
  const profile = summary?.profile || {};
  const keyStats = summary?.keyStats || {};
  const financials = summary?.financials || { annual: [], quarterly: [] };
  const balanceSheet = summary?.balanceSheet || [];

  const changePct = price.changePct || 0;
  const isPositive = changePct >= 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 40 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.amber} />
      }
    >
      {/* Back Button + Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack}>
          <MaterialIcons name="arrow-back" size={22} color={colors.amber} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>

        <View style={styles.heroSection}>
          <Text style={styles.heroTicker}>{ticker} <Text style={styles.heroExchange}>{price.exchange}</Text></Text>
          <Text style={styles.heroName}>{price.longName || price.shortName || name || ticker}</Text>
          
          <View style={styles.heroPriceRow}>
            <Text style={styles.heroPrice}>
              <Text style={styles.heroCurrency}>{price.currency === 'INR' ? '₹' : (price.currency === 'USD' ? '$' : '')}</Text>
              {fmt(price.currentPrice)}
            </Text>
            <View style={[styles.heroChangeBadge, { backgroundColor: isPositive ? 'rgba(0,217,89,0.15)' : 'rgba(255,59,48,0.15)' }]}>
              <Text style={[styles.heroChangeText, { color: isPositive ? colors.green : colors.red }]}>
                {isPositive ? '▲' : '▼'} {fmt(Math.abs(changePct))}%
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* ═══════════════ Price Summary Card ═══════════════ */}
      <SectionCard title="Price Summary" icon="insights">
        <View style={styles.statsGrid}>
          <StatItem label="Day High" value={fmt(price.dayHigh)} />
          <StatItem label="Day Low" value={fmt(price.dayLow)} />
          <StatItem label="52W High" value={fmt(price.fiftyTwoWeekHigh)} color={colors.green} />
          <StatItem label="52W Low" value={fmt(price.fiftyTwoWeekLow)} color={colors.red} />
          <StatItem label="Prev Close" value={fmt(price.previousClose)} />
          <StatItem label="Volume" value={fmtLarge(price.volume)} />
          <StatItem label="Avg Volume" value={fmtLarge(price.avgVolume)} />
          <StatItem label="Market Cap" value={fmtLarge(price.marketCap)} />
        </View>
      </SectionCard>

      {/* ═══════════════ Price Chart ═══════════════ */}
      <SectionCard title="Price Chart" icon="show-chart">
        <PriceChart
          chartData={chart}
          activeRange={chartRange}
          onRangeChange={handleRangeChange}
          loading={chartLoading}
        />
      </SectionCard>

      {/* ═══════════════ Returns Calculator ═══════════════ */}
      <ReturnsSection chartData={summary?.fullChartData || chart} currentPrice={price.currentPrice} currency={price.currency} />

      {/* ═══════════════ Technical Indicators ═══════════════ */}
      <SectionCard title="Technical Indicators" icon="radar">
        {indicators ? (
          <View>
            <View style={styles.indicatorRow}>
              <IndicatorGauge rsi={indicators.rsi14} />
              <View style={styles.indicatorDetails}>
                <IndicatorItem
                  label="50-day SMA"
                  value={indicators.sma50 ? fmt(indicators.sma50) : '—'}
                  signal={indicators.aboveSMA50 ? 'Above' : 'Below'}
                  signalColor={indicators.aboveSMA50 ? colors.green : colors.red}
                />
                <IndicatorItem
                  label="200-day SMA"
                  value={indicators.sma200 ? fmt(indicators.sma200) : '—'}
                  signal={indicators.aboveSMA200 ? 'Above' : 'Below'}
                  signalColor={indicators.aboveSMA200 ? colors.green : colors.red}
                />
                <IndicatorItem
                  label="20-day EMA"
                  value={indicators.ema20 ? fmt(indicators.ema20) : '—'}
                />
                {indicators.macd && (
                  <IndicatorItem
                    label="MACD Signal"
                    value={indicators.macd.histogram > 0 ? 'Bullish' : 'Bearish'}
                    signalColor={indicators.macd.histogram > 0 ? colors.green : colors.red}
                  />
                )}
              </View>
            </View>

            {/* Trend badges */}
            <View style={styles.trendRow}>
              {indicators.goldenCross && (
                <View style={styles.trendBadge}>
                  <Text style={[styles.trendBadgeText, { color: colors.green }]}>Golden Cross</Text>
                </View>
              )}
              {indicators.deathCross && (
                <View style={[styles.trendBadge, { borderColor: colors.red }]}>
                  <Text style={[styles.trendBadgeText, { color: colors.red }]}>Death Cross</Text>
                </View>
              )}
              <View style={[styles.trendBadge, { borderColor: indicators.trend === 'bullish' ? colors.green : indicators.trend === 'bearish' ? colors.red : colors.textFaint }]}>
                <Text style={[styles.trendBadgeText, { color: indicators.trend === 'bullish' ? colors.green : indicators.trend === 'bearish' ? colors.red : colors.textDim }]}>
                  Trend: {indicators.trend.charAt(0).toUpperCase() + indicators.trend.slice(1)}
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <Text style={styles.noDataText}>Insufficient data for indicators</Text>
        )}
      </SectionCard>

      {/* ═══════════════ Key Statistics ═══════════════ */}
      <SectionCard title="Key Statistics" icon="analytics">
        <View style={styles.statsGrid}>
          <StatItem label="P/E Ratio" value={fmt(keyStats.pe, 1)} />
          <StatItem label="EPS" value={fmt(keyStats.eps)} />
          <StatItem label="Dividend Yield" value={fmtPct(keyStats.dividendYield)} />
          <StatItem label="Beta" value={fmt(keyStats.beta)} />
          <StatItem label="Profit Margin" value={fmtPct(keyStats.profitMargin)} />
          <StatItem label="Revenue Growth" value={fmtPct(keyStats.revenueGrowth)} />
          <StatItem label="Return on Equity" value={fmtPct(keyStats.returnOnEquity)} />
          <StatItem label="Debt/Equity" value={fmt(keyStats.debtToEquity, 1)} />
          <StatItem label="Current Ratio" value={fmt(keyStats.currentRatio)} />
          <StatItem label="Target Price" value={fmt(keyStats.targetMeanPrice)} />
        </View>
        {keyStats.recommendationKey ? (
          <View style={styles.recommendation}>
            <Text style={styles.recLabel}>Analyst Consensus</Text>
            <Text style={[styles.recValue, {
              color: keyStats.recommendationKey === 'buy' || keyStats.recommendationKey === 'strong_buy'
                ? colors.green
                : keyStats.recommendationKey === 'sell' || keyStats.recommendationKey === 'strong_sell'
                  ? colors.red : colors.amber,
            }]}>
              {keyStats.recommendationKey.toUpperCase().replace('_', ' ')} ({keyStats.numberOfAnalysts || '?'} analysts)
            </Text>
          </View>
        ) : null}
      </SectionCard>

      {/* ═══════════════ Financials (Revenue & Profit) ═══════════════ */}
      <SectionCard title="Financials (Year over Year)" icon="attach-money">
        <FinancialChart data={financials.annual} currency={price.currency} />

        {/* Tabular data */}
        {financials.annual.length > 0 && (
          <View style={styles.financialTable}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderCell, { flex: 1.2 }]}>Year</Text>
              <Text style={styles.tableHeaderCell}>Revenue</Text>
              <Text style={styles.tableHeaderCell}>Net Income</Text>
              <Text style={styles.tableHeaderCell}>Op. Income</Text>
            </View>
            {[...financials.annual].reverse().map((row, i) => (
              <View key={i} style={styles.tableRow}>
                <Text style={[styles.tableCell, { flex: 1.2 }]}>{row.date?.substring(0, 4) || '—'}</Text>
                <Text style={styles.tableCell}>{fmtLarge(row.revenue)}</Text>
                <Text style={[styles.tableCell, { color: (row.netIncome || 0) >= 0 ? colors.green : colors.red }]}>
                  {fmtLarge(row.netIncome)}
                </Text>
                <Text style={styles.tableCell}>{fmtLarge(row.operatingIncome)}</Text>
              </View>
            ))}
          </View>
        )}
      </SectionCard>

      {/* ═══════════════ Balance Sheet ═══════════════ */}
      {balanceSheet.length > 0 && (
        <SectionCard title="Balance Sheet" icon="account-balance">
          <View style={styles.statsGrid}>
            <StatItem label="Total Assets" value={fmtLarge(balanceSheet[0]?.totalAssets)} />
            <StatItem label="Total Liabilities" value={fmtLarge(balanceSheet[0]?.totalLiabilities)} />
            <StatItem label="Long-Term Debt" value={fmtLarge(balanceSheet[0]?.totalDebt)} />
            <StatItem label="Cash" value={fmtLarge(balanceSheet[0]?.cash)} color={colors.green} />
            <StatItem label="Total Equity" value={fmtLarge(balanceSheet[0]?.totalEquity)} />
          </View>
        </SectionCard>
      )}

      {/* ═══════════════ News & Sentiment ═══════════════ */}
      <SectionCard title="News & Sentiment" icon="article">
        {news.length === 0 ? (
          <Text style={styles.noDataText}>No recent news found for {ticker}</Text>
        ) : (
          news.slice(0, 10).map((article, i) => (
            <TouchableOpacity
              key={article.id || i}
              style={styles.newsItem}
              onPress={() => article.url && Linking.openURL(article.url)}
              activeOpacity={0.7}
            >
              <View style={styles.newsHeader}>
                <SentimentBadge sentiment={article.sentiment} />
                <Text style={styles.newsSource}>{article.source}</Text>
                <Text style={styles.newsDate}>
                  {new Date(article.datetime).toLocaleDateString()}
                </Text>
              </View>
              <Text style={styles.newsHeadline} numberOfLines={2}>{article.headline}</Text>
              {article.summary ? (
                <Text style={styles.newsSummary} numberOfLines={2}>{article.summary}</Text>
              ) : null}
            </TouchableOpacity>
          ))
        )}
      </SectionCard>

      {/* ═══════════════ Company Profile ═══════════════ */}
      {profile.description ? (
        <SectionCard title="About" icon="business">
          <Text style={styles.aboutText} numberOfLines={expandedSection.about ? undefined : 4}>
            {profile.description}
          </Text>
          <TouchableOpacity onPress={() => toggleSection('about')}>
            <Text style={styles.showMore}>
              {expandedSection.about ? 'Show Less' : 'Show More'}
            </Text>
          </TouchableOpacity>
          <View style={styles.profileRow}>
            {profile.employees && <ProfileItem label="Employees" value={fmtLarge(profile.employees)} />}
            {profile.country && <ProfileItem label="HQ" value={`${profile.city}, ${profile.country}`} />}
            {profile.website && (
              <TouchableOpacity onPress={() => Linking.openURL(profile.website)}>
                <Text style={styles.webLink}>{profile.website.replace('https://', '')}</Text>
              </TouchableOpacity>
            )}
          </View>
        </SectionCard>
      ) : null}
    </ScrollView>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function ReturnsSection({ chartData, currentPrice, currency }) {
  if (!chartData || chartData.length < 5 || !currentPrice) return null;

  const currSymbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : '';
  const now = Date.now();
  const periods = [
    { label: '1 Month', days: 30 },
    { label: '3 Months', days: 90 },
    { label: '6 Months', days: 180 },
    { label: '1 Year', days: 365 },
  ];

  const results = periods.map((p) => {
    const targetTimestamp = (now - p.days * 86400000) / 1000;
    // Find closest data point to the target date
    let closest = chartData[0];
    let minDiff = Math.abs((closest.timestamp || 0) - targetTimestamp);
    for (const d of chartData) {
      const diff = Math.abs((d.timestamp || 0) - targetTimestamp);
      if (diff < minDiff && d.close !== null) {
        minDiff = diff;
        closest = d;
      }
    }
    const pastPrice = closest?.close;
    if (!pastPrice || pastPrice <= 0) return { ...p, pct: null };
    const pct = ((currentPrice - pastPrice) / pastPrice) * 100;
    return { ...p, pct: Number(pct.toFixed(2)), pastPrice: Number(pastPrice.toFixed(2)) };
  }).filter((r) => r.pct !== null);

  if (results.length === 0) return null;

  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <MaterialIcons name="trending-up" size={18} color={colors.amber} style={{ marginRight: 6 }} />
        <Text style={styles.sectionTitle}>Returns</Text>
      </View>
      <View style={styles.returnsGrid}>
        {results.map((r) => {
          const isPos = r.pct >= 0;
          return (
            <View key={r.label} style={styles.returnItem}>
              <Text style={styles.returnLabel}>{r.label}</Text>
              <View style={styles.returnValueRow}>
                <MaterialIcons
                  name={isPos ? 'arrow-upward' : 'arrow-downward'}
                  size={14}
                  color={isPos ? colors.green : colors.red}
                />
                <Text style={[styles.returnValue, { color: isPos ? colors.green : colors.red }]}>
                  {isPos ? '+' : ''}{r.pct}%
                </Text>
              </View>
              <Text style={styles.returnSub}>{currSymbol}{r.pastPrice}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function SectionCard({ title, icon, children }) {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        {icon && <MaterialIcons name={icon} size={18} color={colors.amber} style={{ marginRight: 6 }} />}
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function StatItem({ label, value, color }) {
  return (
    <View style={styles.statItem}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, color && { color }]}>{value}</Text>
    </View>
  );
}

function IndicatorItem({ label, value, signal, signalColor }) {
  return (
    <View style={styles.indicatorItem}>
      <Text style={styles.indicatorLabel}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
        <Text style={styles.indicatorValue}>{value}</Text>
        {signal && <Text style={[styles.indicatorSignal, { color: signalColor }]}>{signal}</Text>}
      </View>
    </View>
  );
}

function ProfileItem({ label, value }) {
  return (
    <View style={{ marginRight: 16 }}>
      <Text style={styles.profileLabel}>{label}</Text>
      <Text style={styles.profileValue}>{value}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: 16,
  },
  loadingText: {
    color: colors.textFaint,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 16,
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  backText: {
    color: colors.amber,
    fontSize: 14,
    fontWeight: '700',
  },
  returnsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  returnItem: {
    width: '47%',
    backgroundColor: colors.surface2,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
  },
  returnLabel: {
    fontSize: 12,
    color: colors.textDim,
    fontWeight: '500',
    marginBottom: 6,
  },
  returnValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  returnValue: {
    fontFamily: 'monospace',
    fontSize: 18,
    fontWeight: '800',
  },
  returnSub: {
    fontFamily: 'monospace',
    fontSize: 10,
    color: colors.textFaint,
    marginTop: 4,
  },
  headerContent: {
    marginTop: 8,
  },
  heroSection: {
    marginTop: 10,
  },
  heroTicker: {
    fontFamily: 'monospace',
    fontSize: 24,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: 0.5,
  },
  heroExchange: {
    fontSize: 14,
    color: colors.textDim,
    fontWeight: '600',
  },
  heroName: {
    fontSize: 14,
    color: colors.textDim,
    marginTop: 2,
    fontWeight: '500',
  },
  heroPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 12,
    gap: 12,
  },
  heroPrice: {
    fontFamily: 'monospace',
    fontSize: 42,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: -1,
  },
  heroCurrency: {
    fontSize: 24,
    color: colors.textDim,
    marginRight: 2,
  },
  heroChangeBadge: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginBottom: 4,
  },
  heroChangeText: {
    fontFamily: 'monospace',
    fontSize: 16,
    fontWeight: '800',
  },

  // Section Card
  sectionCard: {
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statItem: {
    width: '48%',
    backgroundColor: colors.surface2,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 2,
    borderWidth: 1,
    borderColor: colors.line,
  },
  statLabel: {
    fontSize: 11.5,
    color: colors.textDim,
    marginBottom: 4,
    fontWeight: '500',
  },
  statValue: {
    fontFamily: 'monospace',
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },

  // Indicators
  indicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  indicatorDetails: {
    flex: 1,
  },
  indicatorItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.line,
  },
  indicatorLabel: {
    fontSize: 11.5,
    color: colors.textFaint,
  },
  indicatorValue: {
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  indicatorSignal: {
    fontSize: 10,
    fontWeight: '700',
  },
  trendRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
    flexWrap: 'wrap',
  },
  trendBadge: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  trendBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },

  // Recommendation
  recommendation: {
    marginTop: 10,
    backgroundColor: colors.surface2,
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  recLabel: {
    fontSize: 10,
    color: colors.textFaint,
    marginBottom: 3,
  },
  recValue: {
    fontSize: 14,
    fontWeight: '800',
  },

  // Financial table
  financialTable: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 8,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: colors.surface2,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  tableHeaderCell: {
    flex: 1,
    fontSize: 9.5,
    fontWeight: '700',
    color: colors.textFaint,
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderTopWidth: 0.5,
    borderTopColor: colors.line,
  },
  tableCell: {
    flex: 1,
    fontFamily: 'monospace',
    fontSize: 11,
    color: colors.text,
    fontWeight: '600',
  },

  // News
  newsItem: {
    backgroundColor: colors.surface2,
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  newsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  newsSource: {
    fontSize: 10,
    color: colors.textFaint,
    fontWeight: '600',
  },
  newsDate: {
    fontSize: 10,
    color: colors.textFaint,
    marginLeft: 'auto',
  },
  newsHeadline: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 17,
  },
  newsSummary: {
    fontSize: 11,
    color: colors.textDim,
    marginTop: 4,
    lineHeight: 16,
  },

  // About
  aboutText: {
    fontSize: 12,
    color: colors.textDim,
    lineHeight: 18,
  },
  showMore: {
    color: colors.amber,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
  },
  profileRow: {
    flexDirection: 'row',
    marginTop: 10,
    flexWrap: 'wrap',
    gap: 10,
  },
  profileLabel: {
    fontSize: 10,
    color: colors.textFaint,
  },
  profileValue: {
    fontSize: 12,
    color: colors.text,
    fontWeight: '600',
  },
  webLink: {
    fontSize: 12,
    color: colors.amber,
    fontWeight: '600',
    marginTop: 10,
  },
  noDataText: {
    color: colors.textFaint,
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 20,
  },
});
