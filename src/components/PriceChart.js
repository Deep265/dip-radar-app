// ---------------------------------------------------------------------------
// DipRadar — Price Chart Component (SVG-based)
// ---------------------------------------------------------------------------

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Line, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { colors } from '../theme/theme';

const RANGES = [
  { key: '1d', label: '1D', range: '1d', interval: '5m' },
  { key: '5d', label: '1W', range: '5d', interval: '15m' },
  { key: '1mo', label: '1M', range: '1mo', interval: '1d' },
  { key: '3mo', label: '3M', range: '3mo', interval: '1d' },
  { key: '1y', label: '1Y', range: '1y', interval: '1wk' },
  { key: '5y', label: '5Y', range: '5y', interval: '1mo' },
];

export default function PriceChart({ chartData, onRangeChange, activeRange = '1mo', loading = false }) {
  const [touchIndex, setTouchIndex] = useState(null);
  const screenWidth = Dimensions.get('window').width - 48;
  const chartHeight = 180;
  const padding = { top: 10, bottom: 20, left: 0, right: 0 };

  if (!chartData || chartData.length === 0) {
    return (
      <View style={[styles.container, { height: chartHeight + 60 }]}>
        <Text style={styles.noData}>{loading ? 'Loading chart...' : 'No chart data available'}</Text>
        <RangeSelector activeRange={activeRange} onRangeChange={onRangeChange} />
      </View>
    );
  }

  const prices = chartData.map((d) => d.close).filter((c) => c !== null);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = maxPrice - minPrice || 1;

  const drawWidth = screenWidth - padding.left - padding.right;
  const drawHeight = chartHeight - padding.top - padding.bottom;

  const points = prices.map((price, i) => ({
    x: padding.left + (i / (prices.length - 1 || 1)) * drawWidth,
    y: padding.top + drawHeight - ((price - minPrice) / priceRange) * drawHeight,
  }));

  // Create smooth path
  const pathD = points.reduce((acc, point, i) => {
    if (i === 0) return `M ${point.x} ${point.y}`;
    return `${acc} L ${point.x} ${point.y}`;
  }, '');

  // Area fill path
  const areaD = `${pathD} L ${points[points.length - 1].x} ${chartHeight - padding.bottom} L ${points[0].x} ${chartHeight - padding.bottom} Z`;

  const isPositive = prices[prices.length - 1] >= prices[0];
  const lineColor = isPositive ? colors.green : colors.red;

  const touchedData = touchIndex !== null && chartData[touchIndex] ? chartData[touchIndex] : null;

  return (
    <View style={styles.container}>
      {/* Touch tooltip */}
      {touchedData && (
        <View style={styles.tooltip}>
          <Text style={styles.tooltipPrice}>
            {touchedData.close?.toFixed(2)}
          </Text>
          <Text style={styles.tooltipDate}>{touchedData.date}</Text>
        </View>
      )}

      <Svg width={screenWidth} height={chartHeight}>
        <Defs>
          <LinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={lineColor} stopOpacity="0.25" />
            <Stop offset="1" stopColor={lineColor} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>

        {/* Grid lines */}
        {[0.25, 0.5, 0.75].map((pct) => (
          <Line
            key={pct}
            x1={0}
            y1={padding.top + drawHeight * pct}
            x2={screenWidth}
            y2={padding.top + drawHeight * pct}
            stroke={colors.line}
            strokeWidth={0.5}
            strokeDasharray="4,4"
          />
        ))}

        {/* Area fill */}
        <Path d={areaD} fill="url(#areaGrad)" />

        {/* Price line */}
        <Path d={pathD} stroke={lineColor} strokeWidth={2} fill="none" />

        {/* Touch indicator */}
        {touchIndex !== null && points[touchIndex] && (
          <>
            <Line
              x1={points[touchIndex].x}
              y1={padding.top}
              x2={points[touchIndex].x}
              y2={chartHeight - padding.bottom}
              stroke={colors.textFaint}
              strokeWidth={1}
              strokeDasharray="3,3"
            />
            <Circle
              cx={points[touchIndex].x}
              cy={points[touchIndex].y}
              r={4}
              fill={lineColor}
              stroke={colors.bg}
              strokeWidth={2}
            />
          </>
        )}
      </Svg>

      {/* Price labels */}
      <View style={styles.priceLabels}>
        <Text style={styles.priceLabel}>{maxPrice.toFixed(2)}</Text>
        <Text style={styles.priceLabel}>{((maxPrice + minPrice) / 2).toFixed(2)}</Text>
        <Text style={styles.priceLabel}>{minPrice.toFixed(2)}</Text>
      </View>

      <RangeSelector activeRange={activeRange} onRangeChange={onRangeChange} />
    </View>
  );
}

function RangeSelector({ activeRange, onRangeChange }) {
  return (
    <View style={styles.rangeRow}>
      {RANGES.map((r) => (
        <TouchableOpacity
          key={r.key}
          style={[styles.rangeBtn, activeRange === r.key && styles.rangeBtnActive]}
          onPress={() => onRangeChange && onRangeChange(r)}
        >
          <Text style={[styles.rangeText, activeRange === r.key && styles.rangeTextActive]}>
            {r.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  noData: {
    color: colors.textFaint,
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 60,
  },
  tooltip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  tooltipPrice: {
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: '700',
    color: colors.amber,
  },
  tooltipDate: {
    fontSize: 11,
    color: colors.textFaint,
  },
  priceLabels: {
    position: 'absolute',
    right: 4,
    top: 10,
    bottom: 40,
    justifyContent: 'space-between',
  },
  priceLabel: {
    fontFamily: 'monospace',
    fontSize: 9,
    color: colors.textFaint,
  },
  rangeRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 8,
  },
  rangeBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: colors.surface2,
    alignItems: 'center',
  },
  rangeBtnActive: {
    backgroundColor: 'rgba(245,166,35,0.15)',
    borderWidth: 1,
    borderColor: colors.amber,
  },
  rangeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textFaint,
  },
  rangeTextActive: {
    color: colors.amber,
    fontWeight: '700',
  },
});
