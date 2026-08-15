import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Vibration, Modal } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from './src/theme/theme';
import { DEFAULT_STOCKS } from './src/data/stocks';
import { registerBackgroundScanner } from './src/services/backgroundTaskManager';
import FeedScreen from './src/screens/FeedScreen';
import NewsScreen from './src/screens/NewsScreen';
import WatchlistScreen from './src/screens/WatchlistScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import StockDetailScreen from './src/screens/StockDetailScreen';

const TABS = [
  { key: 'feed', label: '📡 Feed' },
  { key: 'news', label: '📰 News' },
  { key: 'watchlist', label: '📋 List' },
  { key: 'settings', label: '⚙️ Settings' },
];

export default function App() {
  const [tab, setTab] = useState('feed');
  const [watchlist, setWatchlist] = useState(DEFAULT_STOCKS);
  const [threshold, setThreshold] = useState(4);

  // Stock Detail navigation state
  const [detailScreen, setDetailScreen] = useState(null); // { ticker, name }

  // In-App Alert Popup State
  const [activeAlert, setActiveAlert] = useState(null);

  useEffect(() => {
    registerBackgroundScanner();
    const loadWatchlist = async () => {
      try {
        const saved = await AsyncStorage.getItem('@dipradar_watchlist');
        if (saved) {
          setWatchlist(JSON.parse(saved));
        }
      } catch (e) {}
    };
    loadWatchlist();
  }, []);

  useEffect(() => {
    if (watchlist !== DEFAULT_STOCKS) {
      AsyncStorage.setItem('@dipradar_watchlist', JSON.stringify(watchlist)).catch(() => {});
    }
  }, [watchlist]);

  // Navigate to stock detail
  const openStockDetail = (ticker, name) => {
    setDetailScreen({ ticker, name });
    setActiveAlert(null);
  };

  // Navigate back from stock detail
  const closeStockDetail = () => {
    setDetailScreen(null);
  };

  // Trigger immediate alert popup with phone vibration
  const triggerInAppAlert = (alertData) => {
    try {
      Vibration.vibrate([0, 250, 100, 250]);
    } catch (e) {}
    setActiveAlert(alertData);
  };

  // If viewing stock detail, show that screen instead of tabs
  if (detailScreen) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar style="light" backgroundColor={colors.bg} />
        <StockDetailScreen
          ticker={detailScreen.ticker}
          name={detailScreen.name}
          onBack={closeStockDetail}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" backgroundColor={colors.bg} />

      {/* Alert Notification Modal */}
      {activeAlert && (
        <Modal transparent animationType="fade" visible={!!activeAlert}>
          <View style={styles.modalOverlay}>
            <View style={styles.alertCard}>
              <View style={styles.alertHeader}>
                <View style={styles.alertPulse} />
                <Text style={styles.alertTitle}>🚨 DIP RADAR ALERT DETECTED</Text>
              </View>

              <Text style={styles.alertTicker}>{activeAlert.ticker || 'NVDA'}</Text>
              <Text style={styles.alertSubtitle}>
                {activeAlert.name || 'NVIDIA Corp'} dropped{' '}
                <Text style={{ color: colors.red, fontWeight: '800' }}>
                  {activeAlert.actual ? `${activeAlert.actual}%` : '-5.4%'}
                </Text>
              </Text>

              <View style={styles.alertBadge}>
                <Text style={styles.alertBadgeText}>
                  {activeAlert.cls === 'company'
                    ? '⚠️ COMPANY SPECIFIC (GENUINE ISSUE)'
                    : '⚡ TEMPORARY MARKET DIP (VALUE BUY)'}
                </Text>
              </View>

              <Text style={styles.alertReason}>
                {activeAlert.news || 'Decomposition indicates market-wide drag with intact underlying business fundamentals.'}
              </Text>

              <View style={styles.alertActions}>
                <TouchableOpacity
                  style={styles.alertBtnPrimary}
                  onPress={() => openStockDetail(activeAlert.ticker, activeAlert.name)}
                >
                  <Text style={styles.alertBtnPrimaryText}>Inspect Stock Details →</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.alertBtnDismiss}
                  onPress={() => setActiveAlert(null)}
                >
                  <Text style={styles.alertBtnDismissText}>Dismiss</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.mark} />
          <Text style={styles.brand}>
            Dip<Text style={{ color: colors.amber }}>Radar</Text>
          </Text>
        </View>
        <Text style={styles.tagline}>market noise or company signal — decide in one glance</Text>
      </View>

      <View style={styles.tabs}>
        {TABS.map((t) => (
          <TouchableOpacity key={t.key} style={styles.tab} onPress={() => setTab(t.key)}>
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
            {tab === t.key && <View style={styles.tabUnderline} />}
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'feed' && (
        <FeedScreen
          watchlist={watchlist}
          threshold={threshold}
          onViewStockDetails={openStockDetail}
          onTriggerAlert={triggerInAppAlert}
        />
      )}
      {tab === 'news' && <NewsScreen watchlist={watchlist} />}
      {tab === 'watchlist' && (
        <WatchlistScreen
          watchlist={watchlist}
          setWatchlist={setWatchlist}
          onViewStockDetails={openStockDetail}
        />
      )}
      {tab === 'settings' && (
        <SettingsScreen
          threshold={threshold}
          setThreshold={setThreshold}
          onTriggerAlert={triggerInAppAlert}
        />
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Personal analytics tool. Not investment advice, not a research report.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mark: { width: 9, height: 9, borderRadius: 2, backgroundColor: colors.amber, transform: [{ rotate: '45deg' }] },
  brand: { fontSize: 19, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  tagline: { fontSize: 11.5, color: colors.textFaint, marginTop: 3, fontFamily: 'monospace' },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingTop: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  tab: { flex: 1, alignItems: 'center', paddingBottom: 11 },
  tabText: { fontSize: 11.5, fontWeight: '600', color: colors.textFaint },
  tabTextActive: { color: colors.amber },
  tabUnderline: { height: 2, backgroundColor: colors.amber, width: '100%', marginTop: 9, borderRadius: 2 },
  footer: { paddingVertical: 10, paddingHorizontal: 20, borderTopWidth: 1, borderTopColor: colors.line },
  footerText: { fontSize: 9.5, color: colors.textFaint, textAlign: 'center', lineHeight: 14 },

  // In-app Alert Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  alertCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.amber,
    padding: 20,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  alertPulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.red,
  },
  alertTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.amber,
    letterSpacing: 0.5,
  },
  alertTicker: {
    fontFamily: 'monospace',
    fontSize: 26,
    fontWeight: '900',
    color: colors.text,
  },
  alertSubtitle: {
    fontSize: 14,
    color: colors.textDim,
    marginTop: 2,
  },
  alertBadge: {
    backgroundColor: 'rgba(245,166,35,0.12)',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 10,
  },
  alertBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: colors.amber,
  },
  alertReason: {
    fontSize: 12,
    color: colors.textDim,
    lineHeight: 18,
    marginTop: 10,
  },
  alertActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  alertBtnPrimary: {
    flex: 2,
    backgroundColor: colors.amber,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  alertBtnPrimaryText: {
    color: '#1A1200',
    fontWeight: '800',
    fontSize: 13,
  },
  alertBtnDismiss: {
    flex: 1,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  alertBtnDismissText: {
    color: colors.textFaint,
    fontWeight: '700',
    fontSize: 13,
  },
});
