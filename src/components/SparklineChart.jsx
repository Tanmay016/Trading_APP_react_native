import React from 'react';
import { View } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';

/**
 * SparklineChart
 * Props:
 *   data    – number[]  array of values
 *   color   – string    stroke color (hex)
 *   width   – number    canvas width
 *   height  – number    canvas height
 *   filled  – boolean   show gradient fill below line
 */
export default function SparklineChart({ data = [], color = '#1464ff', width = 60, height = 32, filled = false }) {
  if (!data || data.length < 2) return <View style={{ width, height }} />;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pad = 2;

  const points = data.map((v, i) => ({
    x: (i / (data.length - 1)) * (width - pad * 2) + pad,
    y: height - pad - ((v - min) / range) * (height - pad * 2),
  }));

  const linePath = points.reduce((acc, p, i) =>
    i === 0 ? `M${p.x},${p.y}` : `${acc} L${p.x},${p.y}`, '');

  const fillPath = filled
    ? `${linePath} L${points[points.length - 1].x},${height} L${points[0].x},${height} Z`
    : null;

  const gradId = `grad_${color.replace('#', '')}_${Math.random().toString(36).slice(2, 6)}`;

  return (
    <Svg width={width} height={height}>
      {filled && (
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <Stop offset="100%" stopColor={color} stopOpacity="0" />
          </LinearGradient>
        </Defs>
      )}
      {filled && (
        <Path d={fillPath} fill={`url(#${gradId})`} />
      )}
      <Path
        d={linePath}
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
