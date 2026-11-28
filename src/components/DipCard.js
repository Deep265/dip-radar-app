import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../theme/theme';

export default function DipCard({ dip, onViewDetails }) {
  const currencySymbol = dip.ticker?.endsWith('.NS') || dip.ticker?.endsWith('.BO') ? '₹' : '$';
  const changePct = dip.actual || dip.changePct || 0;

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      style={styles.card}
      onPress={() => onViewDetails && onViewDetails(dip.ticker, dip.name)}
    >
      <View style={styles.leftSection}>
        <View style={styles.tickerRow}>
          <Text style={styles.ticker}>{dip.ticker}</Text>
          {dip.sector && dip.sector !== 'Equity' && (
            <View style={styles.sectorBadge}>
              <Text style={styles.sectorText}>{dip.sector}</Text>
            </View>
          )}
        </View>
        <Text style={styles.name} numberOfLines={1}>{dip.name}</Text>
      </View>

      <View style={styles.rightSection}>
        <Text style={styles.price}>{currencySymbol}{dip.price?.toFixed(2)}</Text>
        <View style={styles.changeBadge}>
          <MaterialIcons name="trending-down" size={12} color={colors.red} />
          <Text style={styles.changeText}>{changePct.toFixed(2)}%</Text>
        </View>
      </View>

      <MaterialIcons name="chevron-right" size={20} color={colors.textFaint} style={styles.chevron} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  leftSection: {
    flex: 1,
  },
  tickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ticker: {
    fontFamily: 'monospace',
    fontWeight: '800',
    fontSize: 15,
    color: colors.text,
    letterSpacing: 0.3,
  },
  sectorBadge: {
    backgroundColor: 'rgba(245,166,35,0.1)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  sectorText: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.amber,
    textTransform: 'uppercase',
  },
  name: {
    fontSize: 12,
    color: colors.textDim,
    marginTop: 3,
    maxWidth: 180,
  },
  rightSection: {
    alignItems: 'flex-end',
    marginRight: 4,
  },
  price: {
    fontFamily: 'monospace',
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  changeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 3,
    backgroundColor: 'rgba(255,59,48,0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  changeText: {
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '700',
    color: colors.red,
  },
  chevron: {
    marginLeft: 4,
  },
});
