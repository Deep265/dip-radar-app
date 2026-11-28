// ---------------------------------------------------------------------------
// DipRadar — Scanner Screen (Scans 480+ Stocks & Market Dips)
// ---------------------------------------------------------------------------

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../theme/theme';
import { scanMarketForDips, clearScannerCache } from '../services/marketScanner';
import { SECTORS } from '../data/allMarketUniverse';
import DipCard from '../components/DipCard';

const REGIONS = [
  { key: 'both', label: 'All Markets' },
  { key: 'us', label: 'US' },
  { key: 'in', label: 'India' },
];

export default function FeedScreen({
  threshold,
  onViewStockDetails,
  region = 'both',
  setRegion,
  sector = 'All Sectors',
  setSector,
  dips = [],
  setDips,
  lastScanTime,
  setLastScanTime,
}) {
  // Local state fallbacks if parent doesn't provide state handlers
  const [localRegion, setLocalRegion] = useState('both');
  const [localSector, setLocalSector] = useState('All Sectors');
  const [localDips, setLocalDips] = useState([]);
  const [localTime, setLocalTime] = useState(new Date());

  const activeRegion = setRegion ? region : localRegion;
  const changeRegion = setRegion || setLocalRegion;

  const activeSector = setSector ? sector : localSector;
  const changeSector = setSector || setLocalSector;

  const activeDips = setDips ? dips : localDips;
  const updateDips = setDips || setLocalDips;

  const activeTime = setLastScanTime ? lastScanTime : localTime;
  const updateTime = setLastScanTime || setLocalTime;

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadDips = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    if (isRefresh) clearScannerCache();

    const results = await scanMarketForDips(threshold, activeRegion, activeSector);
    updateDips(results || []);
    updateTime(new Date());
    setLoading(false);
    setRefreshing(false);
  }, [threshold, activeRegion, activeSector, updateDips, updateTime]);

  useEffect(() => {
    if (activeDips.length === 0 || !activeTime) {
      loadDips();
    }
  }, [loadDips]);

  const onRefresh = () => {
    setRefreshing(true);
    loadDips(true);
  };

  const handleRegionChange = (newRegion) => {
    changeRegion(newRegion);
    clearScannerCache();
  };

  const handleSectorChange = (newSector) => {
    changeSector(newSector);
    clearScannerCache();
  };

  return (
    <ScrollView
      style={styles.wrap}
      contentContainerStyle={{ paddingBottom: 110 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.amber} />
      }
    >
      {/* Header Section */}
      <View style={styles.headerSection}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>Market Scanner</Text>
            <Text style={styles.headerSub}>
              Scanning 480+ major stocks for drops {'>'} {threshold}%
            </Text>
          </View>
          <TouchableOpacity style={styles.scanBtn} onPress={() => loadDips(true)}>
            <MaterialIcons name="radar" size={16} color={colors.amber} />
            <Text style={styles.scanBtnText}>{loading ? 'Scanning...' : 'Rescan'}</Text>
          </TouchableOpacity>
        </View>

        {/* Region Filters */}
        <View style={styles.regionRow}>
          {REGIONS.map((r) => (
            <TouchableOpacity
              key={r.key}
              style={[styles.regionChip, activeRegion === r.key && styles.regionChipActive]}
              onPress={() => handleRegionChange(r.key)}
            >
              <Text style={[styles.regionText, activeRegion === r.key && styles.regionTextActive]}>
                {r.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Sector Filters (Horizontal Scroll) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.sectorScroll}
          contentContainerStyle={{ gap: 6, paddingVertical: 4 }}
        >
          {SECTORS.map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.sectorChip, activeSector === s && styles.sectorChipActive]}
              onPress={() => handleSectorChange(s)}
            >
              <Text style={[styles.sectorText, activeSector === s && styles.sectorTextActive]}>
                {s}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Status Bar */}
        <View style={styles.statusBar}>
          <View style={styles.statusLeft}>
            <View style={[styles.statusDot, { backgroundColor: colors.green }]} />
            <Text style={styles.statusText}>
              {activeSector === 'All Sectors' ? 'All Sectors' : activeSector} · {activeRegion.toUpperCase()}
            </Text>
          </View>
          <Text style={styles.statusTime}>
            {activeDips.length} dips found · {activeTime ? new Date(activeTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
          </Text>
        </View>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.amber} />
            <Text style={styles.loadingText}>Scanning {activeSector} across {activeRegion}...</Text>
          </View>
        ) : activeDips.length === 0 ? (
          <View style={styles.empty}>
            <MaterialIcons name="check-circle-outline" size={48} color={colors.line} />
            <Text style={styles.emptyTitle}>No Dips Detected</Text>
            <Text style={styles.emptyText}>
              No stocks in {activeSector} have fallen more than {threshold}% today.{'\n'}
              Pull down to refresh or adjust parameters in Settings.
            </Text>
          </View>
        ) : (
          activeDips.map((d) => (
            <DipCard
              key={d.ticker}
              dip={d}
              onViewDetails={(ticker, name) => onViewStockDetails && onViewStockDetails(ticker, name)}
            />
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  headerSection: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: colors.bgOuter,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  headerSub: {
    fontSize: 12,
    color: colors.textDim,
    marginTop: 2,
  },
  scanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(245,166,35,0.1)',
    borderWidth: 1,
    borderColor: colors.amber,
    borderRadius: 20,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  scanBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.amber,
  },
  regionRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
  },
  regionChip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  regionChipActive: {
    backgroundColor: 'rgba(245,166,35,0.12)',
    borderColor: colors.amber,
  },
  regionText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textFaint,
  },
  regionTextActive: {
    color: colors.amber,
    fontWeight: '700',
  },
  sectorScroll: {
    marginTop: 8,
  },
  sectorChip: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
  },
  sectorChipActive: {
    backgroundColor: colors.amber,
    borderColor: colors.amber,
  },
  sectorText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textDim,
  },
  sectorTextActive: {
    color: '#1A1200',
    fontWeight: '800',
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    color: colors.textDim,
    fontWeight: '600',
  },
  statusTime: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: colors.textFaint,
  },
  content: {
    padding: 16,
  },
  loadingBox: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  loadingText: {
    color: colors.textFaint,
    fontSize: 13,
    marginTop: 12,
    fontWeight: '500',
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 50,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textDim,
    marginTop: 12,
  },
  emptyText: {
    color: colors.textFaint,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },
});
