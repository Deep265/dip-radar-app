import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Vibration, Modal, BackHandler, Platform, StatusBar as RNStatusBar } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from './src/theme/theme';
import { DEFAULT_STOCKS } from './src/data/stocks';
import { registerBackgroundScanner, requestNotificationPermissions, setupNotificationListener } from './src/services/backgroundTaskManager';
import FeedScreen from './src/screens/FeedScreen';
import WatchlistScreen from './src/screens/WatchlistScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import StockDetailScreen from './src/screens/StockDetailScreen';

const TABS = [
  { key: 'feed', label: 'Scanner', icon: 'radar' },
  { key: 'watchlist', label: 'Watchlist', icon: 'bookmark-outline' },
  { key: 'settings', label: 'Settings', icon: 'tune' },
];

export default function App() {
  const [tab, setTab] = useState('feed');
  const [watchlist, setWatchlist] = useState(DEFAULT_STOCKS);
  const [threshold, setThreshold] = useState(3);

  // Scanner persistent state (survives tab switching and detail screen transitions)
  const [scannerRegion, setScannerRegion] = useState('both');
  const [scannerSector, setScannerSector] = useState('All Sectors');
  const [scannerDips, setScannerDips] = useState([]);
  const [scannerLastTime, setScannerLastTime] = useState(null);

  // Stock Detail navigation state
  const [detailScreen, setDetailScreen] = useState(null); // { ticker, name }

  // In-App Alert Popup State
  const [activeAlert, setActiveAlert] = useState(null);

  useEffect(() => {
    registerBackgroundScanner();
    requestNotificationPermissions();

    const listener = setupNotificationListener((ticker) => {
      setDetailScreen({ ticker, name: ticker });
      setActiveAlert(null);
    });

    const loadWatchlist = async () => {
      try {
        const saved = await AsyncStorage.getItem('@dipradar_watchlist');
        if (saved) {
          setWatchlist(JSON.parse(saved));
        }
      } catch (e) {}
    };
    loadWatchlist();

    return () => {
      if (listener && typeof listener.remove === 'function') {
        listener.remove();
      }
    };
  }, []);

  useEffect(() => {
    if (watchlist !== DEFAULT_STOCKS) {
      AsyncStorage.setItem('@dipradar_watchlist', JSON.stringify(watchlist)).catch(() => {});
    }
  }, [watchlist]);

  useEffect(() => {
    const backAction = () => {
      if (detailScreen) {
        setDetailScreen(null);
        return true;
      }
      return false;
    };
    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, [detailScreen]);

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

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" backgroundColor={colors.bg} />

      {/* Alert Notification Modal */}
      {activeAlert && (
        <Modal transparent animationType="fade" visible={!!activeAlert}>
          <View style={styles.modalOverlay}>
            <View style={styles.alertCard}>
              <View style={styles.alertHeader}>
                <MaterialIcons name="warning-amber" size={20} color={colors.amber} />
                <Text style={styles.alertTitle}>DIP ALERT DETECTED</Text>
              </View>

              <Text style={styles.alertTicker}>{activeAlert.ticker || 'NVDA'}</Text>
              <Text style={styles.alertSubtitle}>
                {activeAlert.name || 'NVIDIA Corp'} dropped{' '}
                <Text style={{ color: colors.red, fontWeight: '800' }}>
                  {activeAlert.actual ? `${activeAlert.actual}%` : '-5.4%'}
                </Text>
              </Text>

              <Text style={styles.alertReason}>
                This stock has dropped past your dip detection threshold. Tap below to inspect full details.
              </Text>

              <View style={styles.alertActions}>
                <TouchableOpacity
                  style={styles.alertBtnPrimary}
                  onPress={() => openStockDetail(activeAlert.ticker, activeAlert.name)}
                >
                  <Text style={styles.alertBtnPrimaryText}>View Details</Text>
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

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.mark} />
          <Text style={styles.brand}>
            Dip<Text style={{ color: colors.amber }}>Radar</Text>
          </Text>
        </View>
      </View>

      {/* Screen Content — persistent tab rendering */}
      <View style={{ flex: 1 }}>
        <View style={[styles.screenContainer, { display: tab === 'feed' ? 'flex' : 'none' }]}>
          <FeedScreen
            threshold={threshold}
            onViewStockDetails={openStockDetail}
            region={scannerRegion}
            setRegion={setScannerRegion}
            sector={scannerSector}
            setSector={setScannerSector}
            dips={scannerDips}
            setDips={setScannerDips}
            lastScanTime={scannerLastTime}
            setLastScanTime={setScannerLastTime}
          />
        </View>

        <View style={[styles.screenContainer, { display: tab === 'watchlist' ? 'flex' : 'none' }]}>
          <WatchlistScreen
            watchlist={watchlist}
            setWatchlist={setWatchlist}
            onViewStockDetails={openStockDetail}
          />
        </View>

        <View style={[styles.screenContainer, { display: tab === 'settings' ? 'flex' : 'none' }]}>
          <SettingsScreen
            threshold={threshold}
            setThreshold={setThreshold}
            onTriggerAlert={triggerInAppAlert}
          />
        </View>
      </View>

      {/* Bottom Tab Bar (With generous bottom padding to avoid navbar clipping) */}
      <View style={styles.tabBar}>
        {TABS.map((t) => (
          <TouchableOpacity key={t.key} style={styles.tab} onPress={() => setTab(t.key)} activeOpacity={0.7}>
            <MaterialIcons
              name={t.icon}
              size={22}
              color={tab === t.key ? colors.amber : colors.textFaint}
            />
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Full-Screen Stock Detail Overlay (Preserves FeedScreen in background so back navigation retains state) */}
      {detailScreen && (
        <View style={styles.detailOverlay}>
          <StockDetailScreen
            ticker={detailScreen.ticker}
            name={detailScreen.name}
            onBack={closeStockDetail}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 0,
  },
  screenContainer: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: colors.bgOuter,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mark: { width: 10, height: 10, borderRadius: 3, backgroundColor: colors.amber, transform: [{ rotate: '45deg' }] },
  brand: { fontSize: 20, fontWeight: '900', color: colors.text, letterSpacing: -0.5 },

  // Bottom Tab Bar (Generous bottom padding for safe rendering above Android/iOS navbars)
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.bgOuter,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    paddingTop: 10,
  },
  tab: { flex: 1, alignItems: 'center', gap: 3 },
  tabText: { fontSize: 10, fontWeight: '600', color: colors.textFaint },
  tabTextActive: { color: colors.amber, fontWeight: '700' },

  // Full-Screen Stock Detail Overlay
  detailOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.bg,
    zIndex: 100,
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 0,
  },

  // Alert Modal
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
    borderWidth: 1.5,
    borderColor: colors.amber,
    padding: 20,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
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
