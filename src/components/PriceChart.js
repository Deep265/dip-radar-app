// ---------------------------------------------------------------------------
// DipRadar — Interactive Price Chart (react-native-gifted-charts)
// ---------------------------------------------------------------------------

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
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
  const screenWidth = Dimensions.get('window').width - 64;

  if (!chartData || chartData.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.noData}>{loading ? 'Loading chart...' : 'No chart data available'}</Text>
        <RangeSelector activeRange={activeRange} onRangeChange={onRangeChange} />
      </View>
    );
  }

  // Prepare data for gifted-charts
  const prices = chartData
    .map((d) => d.close)
    .filter((c) => c !== null && !isNaN(c));

  if (prices.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.noData}>No valid price data</Text>
        <RangeSelector activeRange={activeRange} onRangeChange={onRangeChange} />
      </View>
    );
  }

  const isPositive = prices[prices.length - 1] >= prices[0];
  const lineColor = isPositive ? colors.green : colors.red;

  // Downsample for performance if too many points
  const maxPoints = 120;
  let sampledData = chartData.filter((d) => d.close !== null && !isNaN(d.close));
  if (sampledData.length > maxPoints) {
    const step = Math.ceil(sampledData.length / maxPoints);
    sampledData = sampledData.filter((_, i) => i % step === 0);
    // Always include the last point
    const last = chartData.filter((d) => d.close !== null && !isNaN(d.close));
    if (last.length > 0) {
      sampledData[sampledData.length - 1] = last[last.length - 1];
    }
  }

  const lineData = sampledData.map((d, i) => ({
    value: d.close,
    date: d.date || '',
    dataPointText: '',
    label: '',
  }));

  // Show sparse x-axis labels
  const labelInterval = Math.max(1, Math.floor(lineData.length / 5));
  lineData.forEach((item, i) => {
    if (i % labelInterval === 0 || i === lineData.length - 1) {
      const dateStr = sampledData[i]?.date || '';
      item.label = dateStr.substring(5); // MM-DD format
    }
  });

  const chartWidth = Math.max(screenWidth, lineData.length * 4);

  return (
    <View style={styles.container}>
      <LineChart
        data={lineData}
        width={chartWidth}
        height={200}
        color={lineColor}
        thickness={2}
        hideDataPoints
        curved
        areaChart
        startFillColor={lineColor}
        startOpacity={0.3}
        endFillColor={lineColor}
        endOpacity={0.01}
        spacing={Math.max(3, chartWidth / lineData.length)}
        backgroundColor={colors.surface}
        rulesColor={colors.line}
        rulesType="dashed"
        yAxisColor="transparent"
        xAxisColor={colors.line}
        yAxisTextStyle={styles.axisText}
        xAxisLabelTextStyle={styles.axisLabel}
        noOfSections={4}
        scrollAnimation
        isAnimated
        animationDuration={600}
        pointerConfig={{
          pointerStripColor: colors.textFaint,
          pointerStripWidth: 1,
          pointerColor: lineColor,
          radius: 5,
          pointerLabelWidth: 120,
          pointerLabelHeight: 50,
          activatePointersOnLongPress: true,
          autoAdjustPointerLabelPosition: true,
          pointerLabelComponent: (items) => {
            const item = items[0];
            if (!item) return null;
            return (
              <View style={styles.tooltipContainer}>
                <Text style={styles.tooltipPrice}>
                  {item.value?.toFixed(2)}
                </Text>
                <Text style={styles.tooltipDate}>
                  {item.date || ''}
                </Text>
              </View>
            );
          },
        }}
      />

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
  axisText: {
    fontFamily: 'monospace',
    fontSize: 9,
    color: colors.textFaint,
  },
  axisLabel: {
    fontFamily: 'monospace',
    fontSize: 8,
    color: colors.textFaint,
    width: 50,
  },
  tooltipContainer: {
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.amber,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  tooltipPrice: {
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: '800',
    color: colors.amber,
  },
  tooltipDate: {
    fontSize: 10,
    color: colors.textFaint,
    marginTop: 2,
  },
  rangeRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 12,
  },
  rangeBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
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
