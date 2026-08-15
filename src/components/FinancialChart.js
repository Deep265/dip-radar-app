// ---------------------------------------------------------------------------
// DipRadar — Financial Bar Chart Component (Revenue / Profit YoY)
// ---------------------------------------------------------------------------

import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { colors } from '../theme/theme';

function formatLargeNumber(num) {
  if (num === null || num === undefined) return '—';
  const abs = Math.abs(num);
  if (abs >= 1e12) return `${(num / 1e12).toFixed(1)}T`;
  if (abs >= 1e9) return `${(num / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `${(num / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${(num / 1e3).toFixed(1)}K`;
  return num.toFixed(0);
}

export default function FinancialChart({ data, title = 'Revenue & Profit', currency = 'USD' }) {
  const screenWidth = Dimensions.get('window').width - 64;
  const chartHeight = 160;
  const barPadding = 8;

  if (!data || data.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.noData}>No financial data available</Text>
      </View>
    );
  }

  // Reverse so oldest is first
  const sorted = [...data].reverse();
  const maxRevenue = Math.max(...sorted.map((d) => Math.abs(d.revenue || 0)), 1);

  const groupWidth = (screenWidth - barPadding * 2) / sorted.length;
  const barWidth = Math.min(groupWidth * 0.35, 24);
  const chartBottom = chartHeight - 30;
  const maxBarHeight = chartBottom - 20;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>

      <Svg width={screenWidth} height={chartHeight}>
        {sorted.map((item, i) => {
          const x = barPadding + i * groupWidth + groupWidth / 2;
          const revenueH = ((Math.abs(item.revenue || 0)) / maxRevenue) * maxBarHeight;
          const profitH = ((Math.abs(item.netIncome || 0)) / maxRevenue) * maxBarHeight;
          const isProfit = (item.netIncome || 0) >= 0;

          const year = item.date ? item.date.substring(0, 4) : `Y${i + 1}`;

          return (
            <React.Fragment key={i}>
              {/* Revenue bar */}
              <Rect
                x={x - barWidth - 2}
                y={chartBottom - revenueH}
                width={barWidth}
                height={revenueH}
                rx={3}
                fill={colors.amber}
                opacity={0.85}
              />

              {/* Profit bar */}
              <Rect
                x={x + 2}
                y={chartBottom - profitH}
                width={barWidth}
                height={profitH}
                rx={3}
                fill={isProfit ? colors.green : colors.red}
                opacity={0.85}
              />

              {/* Revenue label */}
              <SvgText
                x={x - barWidth / 2 - 2}
                y={chartBottom - revenueH - 4}
                fontSize={8}
                fill={colors.textFaint}
                textAnchor="middle"
              >
                {formatLargeNumber(item.revenue)}
              </SvgText>

              {/* Year label */}
              <SvgText
                x={x}
                y={chartBottom + 14}
                fontSize={9}
                fill={colors.textDim}
                textAnchor="middle"
                fontWeight="600"
              >
                {year}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.amber }]} />
          <Text style={styles.legendText}>Revenue</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.green }]} />
          <Text style={styles.legendText}>Net Income</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  noData: {
    color: colors.textFaint,
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 30,
  },
  legend: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 6,
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 10,
    color: colors.textFaint,
    fontWeight: '600',
  },
});
