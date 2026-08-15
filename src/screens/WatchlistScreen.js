import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { colors } from '../theme/theme';

export default function WatchlistScreen({ watchlist, setWatchlist, onViewStockDetails }) {
  const [input, setInput] = useState('');

  const addTicker = () => {
    const val = input.trim().toUpperCase();
    if (!val) return;
    if (watchlist.find((s) => s.ticker === val)) {
      setInput('');
      return;
    }
    setWatchlist([...watchlist, { ticker: val, name: 'Custom ticker', beta: 1 + Math.random() - 0.5, sector: '—' }]);
    setInput('');
  };

  const removeTicker = (ticker) => {
    setWatchlist(watchlist.filter((s) => s.ticker !== ticker));
  };

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="TICKER e.g. TCS.NS or AAPL"
          placeholderTextColor={colors.textFaint}
          value={input}
          onChangeText={setInput}
          autoCapitalize="characters"
        />
        <TouchableOpacity style={styles.addBtn} onPress={addTicker}>
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionHeader}>TRACKED STOCKS ({watchlist.length}) — TAP FOR DETAILS</Text>

      {watchlist.map((s) => (
        <TouchableOpacity
          key={s.ticker}
          style={styles.item}
          activeOpacity={0.7}
          onPress={() => onViewStockDetails && onViewStockDetails(s.ticker, s.name)}
        >
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={styles.ticker}>{s.ticker}</Text>
              {s.sector && <Text style={styles.sectorBadge}>{s.sector}</Text>}
            </View>
            <Text style={styles.name}>{s.name}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Text style={styles.viewLink}>View →</Text>
            <TouchableOpacity onPress={() => removeTicker(s.ticker)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.remove}>✕</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      ))}

      <View style={styles.notice}>
        <Text style={styles.noticeText}>
          <Text style={{ color: colors.amber, fontWeight: '700' }}>Note — </Text>
          DipRadar scans these tickers continuously. Tap any ticker above to view its live chart, financials, and news sentiment.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  sectionHeader: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.textFaint,
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 4,
  },
  inputRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontFamily: 'monospace',
    fontSize: 13,
    color: colors.text,
  },
  addBtn: {
    backgroundColor: colors.amber,
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  addBtnText: { color: '#1A1200', fontWeight: '700', fontSize: 13 },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  ticker: { fontFamily: 'monospace', fontWeight: '700', fontSize: 14, color: colors.text },
  sectorBadge: {
    fontSize: 9.5,
    color: colors.amber,
    backgroundColor: 'rgba(245,166,35,0.12)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    fontWeight: '600',
  },
  name: { fontSize: 11.5, color: colors.textDim, marginTop: 2 },
  viewLink: { fontSize: 12, fontWeight: '700', color: colors.amber },
  remove: { color: colors.textFaint, fontSize: 13, padding: 4 },
  notice: {
    backgroundColor: 'rgba(245,166,35,0.08)',
    borderWidth: 1,
    borderColor: colors.amberDim,
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
  },
  noticeText: { fontSize: 11.5, lineHeight: 17, color: colors.textDim },
});
