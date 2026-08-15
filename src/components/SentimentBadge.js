// ---------------------------------------------------------------------------
// DipRadar — Sentiment Badge Component
// ---------------------------------------------------------------------------

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../theme/theme';

const SENTIMENT_CONFIG = {
  positive: { emoji: '🟢', label: 'Bullish', bg: 'rgba(16,185,129,0.15)', fg: colors.green },
  slightly_positive: { emoji: '🟢', label: 'Bullish', bg: 'rgba(16,185,129,0.10)', fg: colors.green },
  negative: { emoji: '🔴', label: 'Bearish', bg: 'rgba(240,83,61,0.15)', fg: colors.red },
  slightly_negative: { emoji: '🔴', label: 'Bearish', bg: 'rgba(240,83,61,0.10)', fg: colors.red },
  neutral: { emoji: '⚪', label: 'Neutral', bg: 'rgba(139,147,167,0.12)', fg: colors.textDim },
};

export default function SentimentBadge({ sentiment, compact = false }) {
  const config = SENTIMENT_CONFIG[sentiment] || SENTIMENT_CONFIG.neutral;

  if (compact) {
    return (
      <View style={[styles.badgeCompact, { backgroundColor: config.bg }]}>
        <Text style={styles.emoji}>{config.emoji}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Text style={styles.emoji}>{config.emoji}</Text>
      <Text style={[styles.label, { color: config.fg }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  badgeCompact: {
    paddingVertical: 2,
    paddingHorizontal: 5,
    borderRadius: 8,
  },
  emoji: {
    fontSize: 10,
  },
  label: {
    fontSize: 9.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
});
