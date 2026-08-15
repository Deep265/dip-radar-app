import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, StyleSheet } from 'react-native';
import { colors } from '../theme/theme';
import { fetchLatestMoves } from '../data/stocks';
import DipCard from '../components/DipCard';

export default function FeedScreen({ watchlist, threshold, onViewStockDetails, onTriggerAlert }) {
  const [dips, setDips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');
  const [asOf, setAsOf] = useState(new Date());

  const loadDips = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    const data = await fetchLatestMoves(watchlist, threshold);
    setDips(data || []);
    setAsOf(new Date());
    setLoading(false);
    setRefreshing(false);
  }, [watchlist, threshold]);

  useEffect(() => {
    loadDips();
  }, [loadDips]);

  const onRefresh = () => {
    setRefreshing(true);
    loadDips(true);
  };

  const handleTestAlert = () => {
    if (onTriggerAlert) {
      const topDip = dips.length > 0 ? dips[0] : {
        ticker: 'NVDA',
        name: 'NVIDIA Corp',
        actual: -5.4,
        cls: 'market',
        news: 'Broad market technology index profit booking. Fundamental semiconductor demand intact.',
      };
      onTriggerAlert(topDip);
    }
  };

  const filteredDips = dips.filter((d) => {
    if (filter === 'market') return d.cls === 'market' || d.is_temporary;
    if (filter === 'company') return d.cls === 'company';
    return true;
  });

  const counts = dips.reduce(
    (acc, d) => ({ ...acc, [d.cls]: (acc[d.cls] || 0) + 1 }),
    { market: 0, company: 0, mixed: 0 }
  );

  const isIndian = (ticker) => ticker.endsWith('.NS') || ticker.endsWith('.BO');
  const indianDips = filteredDips.filter(d => isIndian(d.ticker));
  const usDips = filteredDips.filter(d => !isIndian(d.ticker));

  return (
    <ScrollView
      style={styles.wrap}
      contentContainerStyle={{ padding: 16, paddingBottom: 30 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.amber} />
      }
    >
      
      <View style={styles.summaryRow}>
        <SummaryCard label="Market-wide" value={counts.market} color={colors.textDim} />
        <SummaryCard label="Company" value={counts.company} color={colors.red} />
        <SummaryCard label="Mixed" value={counts.mixed} color={colors.amber} />
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'all' && styles.filterChipActive]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>All Dips</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'market' && styles.filterChipActive]}
          onPress={() => setFilter('market')}
        >
          <Text style={[styles.filterText, filter === 'market' && styles.filterTextActive]}>Temporary Only</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterChip, filter === 'company' && styles.filterChipActive]}
          onPress={() => setFilter('company')}
        >
          <Text style={[styles.filterText, filter === 'company' && styles.filterTextActive]}>Company Only</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.refreshRow}>
        <Text style={styles.asOf}>
          {asOf.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <TouchableOpacity style={styles.testAlertBtn} onPress={handleTestAlert}>
            <Text style={styles.testAlertText}>⚡ Test Alert</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.refreshBtn} onPress={() => loadDips()}>
            <View style={styles.dot} />
            <Text style={styles.refreshText}>{loading ? 'Scanning...' : 'Rescan'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={colors.amber} />
          <Text style={styles.loadingText}>Scanning {watchlist.length} stocks for dips...</Text>
        </View>
      ) : filteredDips.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyBig}>◇</Text>
          <Text style={styles.emptyText}>
            No dips matching filter criteria past your {threshold}% threshold right now.{'\n'}
            Try switching filters or adjusting threshold in Settings.
          </Text>
        </View>
      ) : (
        <View>
          {usDips.length > 0 && (
            <View style={styles.marketSection}>
              <Text style={styles.marketTitle}>🇺🇸 US Markets</Text>
              {usDips.map((d) => (
                <DipCard
                  key={d.ticker}
                  dip={d}
                  onViewDetails={(ticker, name) => onViewStockDetails && onViewStockDetails(ticker, name)}
                />
              ))}
            </View>
          )}

          {indianDips.length > 0 && (
            <View style={[styles.marketSection, { marginTop: usDips.length > 0 ? 10 : 0 }]}>
              <Text style={styles.marketTitle}>🇮🇳 Indian Markets</Text>
              {indianDips.map((d) => (
                <DipCard
                  key={d.ticker}
                  dip={d}
                  onViewDetails={(ticker, name) => onViewStockDetails && onViewStockDetails(ticker, name)}
                />
              ))}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

function SummaryCard({ label, value, color }) {
  return (
    <View style={styles.summaryCard}>
      <Text style={[styles.summaryNum, { color }]}>{value}</Text>
      <Text style={styles.summaryLbl}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  summaryRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 10,
  },
  summaryNum: { fontFamily: 'monospace', fontSize: 20, fontWeight: '700' },
  summaryLbl: { fontSize: 10.5, color: colors.textFaint, marginTop: 2, textTransform: 'uppercase' },
  filterRow: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  filterChip: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
  },
  filterChipActive: { backgroundColor: colors.surface2, borderColor: colors.amber },
  filterText: { fontSize: 11, fontWeight: '600', color: colors.textFaint },
  filterTextActive: { color: colors.amber, fontWeight: '700' },
  refreshRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  asOf: { fontFamily: 'monospace', fontSize: 10.5, color: colors.textFaint },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.green },
  refreshText: { fontSize: 11.5, fontWeight: '600', color: colors.text },
  testAlertBtn: {
    backgroundColor: 'rgba(245,166,35,0.15)',
    borderWidth: 1,
    borderColor: colors.amber,
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  testAlertText: { fontSize: 11.5, fontWeight: '700', color: colors.amber },
  loadingBox: { paddingVertical: 40, alignItems: 'center' },
  loadingText: { color: colors.textFaint, fontSize: 12, marginTop: 10 },
  empty: { alignItems: 'center', paddingVertical: 50, paddingHorizontal: 20 },
  emptyBig: { fontSize: 28, color: colors.textFaint, marginBottom: 10 },
  emptyText: { color: colors.textFaint, textAlign: 'center', fontSize: 13, lineHeight: 19 },
  marketSection: { marginBottom: 10 },
  marketTitle: { fontSize: 13, fontWeight: '800', color: colors.text, marginBottom: 12, marginLeft: 4, letterSpacing: 0.5 },
});
