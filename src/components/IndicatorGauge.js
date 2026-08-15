// ---------------------------------------------------------------------------
// DipRadar — RSI Indicator Gauge Component
// ---------------------------------------------------------------------------

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Line, Text as SvgText } from 'react-native-svg';
import { colors } from '../theme/theme';

export default function IndicatorGauge({ rsi, label = 'RSI (14)' }) {
  if (rsi === null || rsi === undefined) {
    return (
      <View style={styles.container}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.noData}>—</Text>
      </View>
    );
  }

  const size = 100;
  const center = size / 2;
  const radius = 36;
  const startAngle = -210;
  const endAngle = 30;
  const totalAngle = endAngle - startAngle;

  // RSI to angle
  const rsiAngle = startAngle + (rsi / 100) * totalAngle;

  // Arc helper
  function polarToCartesian(cx, cy, r, angleDeg) {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  }

  function describeArc(cx, cy, r, start, end) {
    const s = polarToCartesian(cx, cy, r, start);
    const e = polarToCartesian(cx, cy, r, end);
    const largeArc = end - start > 180 ? 1 : 0;
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${largeArc} 1 ${e.x} ${e.y}`;
  }

  // Color based on RSI
  let rsiColor = colors.amber;
  let rsiLabel = 'Neutral';
  if (rsi >= 70) { rsiColor = colors.red; rsiLabel = 'Overbought'; }
  else if (rsi >= 60) { rsiColor = '#F5A623'; rsiLabel = 'High'; }
  else if (rsi <= 30) { rsiColor = colors.green; rsiLabel = 'Oversold'; }
  else if (rsi <= 40) { rsiColor = '#4ADE80'; rsiLabel = 'Low'; }

  const needleEnd = polarToCartesian(center, center, radius - 6, rsiAngle);

  return (
    <View style={styles.container}>
      <Svg width={size} height={size * 0.7} viewBox={`0 10 ${size} ${size * 0.65}`}>
        {/* Background arc */}
        <Path
          d={describeArc(center, center, radius, startAngle, endAngle)}
          stroke={colors.surface2}
          strokeWidth={8}
          fill="none"
          strokeLinecap="round"
        />

        {/* Oversold zone (0-30) */}
        <Path
          d={describeArc(center, center, radius, startAngle, startAngle + totalAngle * 0.3)}
          stroke="rgba(74,222,128,0.3)"
          strokeWidth={8}
          fill="none"
          strokeLinecap="round"
        />

        {/* Overbought zone (70-100) */}
        <Path
          d={describeArc(center, center, radius, startAngle + totalAngle * 0.7, endAngle)}
          stroke="rgba(240,83,61,0.3)"
          strokeWidth={8}
          fill="none"
          strokeLinecap="round"
        />

        {/* Active arc */}
        <Path
          d={describeArc(center, center, radius, startAngle, rsiAngle)}
          stroke={rsiColor}
          strokeWidth={8}
          fill="none"
          strokeLinecap="round"
        />

        {/* Needle */}
        <Line
          x1={center}
          y1={center}
          x2={needleEnd.x}
          y2={needleEnd.y}
          stroke={colors.text}
          strokeWidth={1.5}
        />
        <Circle cx={center} cy={center} r={3} fill={colors.text} />

        {/* Labels */}
        <SvgText x={center - radius - 2} y={center + 12} fontSize={7} fill={colors.textFaint} textAnchor="middle">0</SvgText>
        <SvgText x={center + radius + 2} y={center + 12} fontSize={7} fill={colors.textFaint} textAnchor="middle">100</SvgText>
      </Svg>

      <Text style={[styles.value, { color: rsiColor }]}>{rsi.toFixed(1)}</Text>
      <Text style={styles.rsiLabel}>{rsiLabel}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  value: {
    fontFamily: 'monospace',
    fontSize: 18,
    fontWeight: '800',
    marginTop: -4,
  },
  rsiLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.textDim,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 1,
  },
  label: {
    fontSize: 10,
    color: colors.textFaint,
    marginTop: 2,
  },
  noData: {
    fontFamily: 'monospace',
    fontSize: 20,
    color: colors.textFaint,
    marginTop: 10,
  },
});
