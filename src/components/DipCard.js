import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from '../theme/theme';
import { badgeLabel } from '../data/stocks';

const badgeColors = {
  market: { bg: 'rgba(16,185,129,0.15)', fg: colors.green },
  company: { bg: 'rgba(240,83,61,0.15)', fg: colors.red },
  mixed: { bg: 'rgba(245,166,35,0.15)', fg: colors.amber },
};

export default function DipCard({ dip, onViewDetails }) {
  const [open, setOpen] = useState(false);
  const isTemp = dip.is_temporary || dip.cls === 'market';
  const bc = isTemp ? badgeColors.market : badgeColors[dip.cls] || badgeColors.mixed;

  const label = isTemp
    ? '⚡ TEMPORARY MARKET DIP (VALUE BUY)'
    : badgeLabel(dip.cls);

  const currencySymbol = dip.ticker?.endsWith('.NS') || dip.ticker?.endsWith('.BO') ? '₹' : '$';

  return (
    <TouchableOpacity activeOpacity={0.85} style={[styles.card, isTemp && styles.cardHighlight]} onPress={() => setOpen(!open)}>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.ticker}>{dip.ticker}</Text>
          <Text style={styles.name}>{dip.name}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.price}>{currencySymbol}{dip.price}</Text>
          <Text style={styles.chg}>{dip.actual ? dip.actual.toFixed(2) : 0}%</Text>
        </View>
      </View>

      <View style={[styles.badge, { backgroundColor: bc.bg }]}>
        <Text style={[styles.badgeText, { color: bc.fg }]}>{label}</Text>
      </View>

      <View style={styles.signalBar}>
        <View style={[styles.segMarket, { flex: dip.marketPortion || 0.001 }]} />
        <View style={[styles.segCompany, { flex: dip.companyPortion || 0.001 }]} />
      </View>
      <View style={styles.captionRow}>
        <Text style={styles.caption}>market {((dip.marketPortion || 0) * 100).toFixed(0)}%</Text>
        <Text style={styles.caption}>company {((dip.companyPortion || 0) * 100).toFixed(0)}%</Text>
      </View>

      {open && (
        <View style={styles.detail}>
          <DetailRow k="Beta" v={(dip.beta || 1.0).toFixed(2)} />
          <DetailRow k="Expected move (beta-adj.)" v={`${(dip.expected || 0).toFixed(2)}%`} />
          <DetailRow k="Excess return (Idiosyncratic)" v={`${(dip.excess || 0).toFixed(2)}%`} />
          <DetailRow k="Volume vs. avg" v={`${(dip.volumeSpike || 1.0).toFixed(1)}×`} />
          <DetailRow k="Sector" v={dip.sector || 'Equity'} />
          <Text style={styles.note}>
            <Text style={{ color: colors.amber, fontWeight: '700' }}>Signal Context: </Text>
            {dip.news}
          </Text>

          {/* View Details Button */}
          <TouchableOpacity
            style={styles.detailsBtn}
            onPress={() => onViewDetails && onViewDetails(dip.ticker, dip.name)}
          >
            <Text style={styles.detailsBtnText}>View Full Details →</Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );
}

function DetailRow({ k, v }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailK}>{k}</Text>
      <Text style={styles.detailV}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  cardHighlight: {
    borderColor: 'rgba(16,185,129,0.4)',
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  ticker: { fontFamily: 'monospace', fontWeight: '700', fontSize: 15, color: colors.text },
  name: { fontSize: 11.5, color: colors.textFaint, marginTop: 1 },
  price: { fontFamily: 'monospace', fontSize: 15, fontWeight: '600', color: colors.text },
  chg: { fontFamily: 'monospace', fontSize: 12.5, fontWeight: '600', color: colors.red, marginTop: 2 },
  badge: { alignSelf: 'flex-start', borderRadius: 20, paddingVertical: 4, paddingHorizontal: 10, marginTop: 9 },
  badgeText: { fontSize: 9.5, fontWeight: '800', letterSpacing: 0.3, textTransform: 'uppercase' },
  signalBar: { flexDirection: 'row', height: 6, borderRadius: 4, overflow: 'hidden', marginTop: 10, backgroundColor: '#0e131c' },
  segMarket: { backgroundColor: colors.green, opacity: 0.8 },
  segCompany: { backgroundColor: colors.red },
  captionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  caption: { fontFamily: 'monospace', fontSize: 9.5, color: colors.textFaint },
  detail: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  detailK: { fontSize: 12, color: colors.textFaint },
  detailV: { fontFamily: 'monospace', fontSize: 12, fontWeight: '600', color: colors.text },
  note: { fontSize: 11.5, color: colors.textDim, marginTop: 8, lineHeight: 17 },
  detailsBtn: {
    marginTop: 12,
    backgroundColor: 'rgba(245,166,35,0.12)',
    borderWidth: 1,
    borderColor: colors.amber,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  detailsBtnText: {
    color: colors.amber,
    fontSize: 13,
    fontWeight: '800',
  },
});
