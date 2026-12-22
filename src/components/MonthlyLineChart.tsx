import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Line, Path, Stop } from 'react-native-svg';
import { colors } from '../theme/colors';

export interface MonthlyChartDatum {
  label: string;
  income: number;
  expense: number;
}

interface Props {
  data: MonthlyChartDatum[];
  height?: number;
}

export const MonthlyLineChart: React.FC<Props> = ({ data, height = 190 }) => {
  const [width, setWidth] = useState(290);
  const padLeft = 14;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 16;

  const plotW = Math.max(10, width - padLeft - padRight);
  const plotH = Math.max(10, height - padTop - padBottom);

  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.income, d.expense))
  );

  const getX = (idx: number) => {
    if (data.length <= 1) return padLeft + plotW / 2;
    return padLeft + (idx / (data.length - 1)) * plotW;
  };

  const getY = (val: number) => padTop + plotH - (val / maxVal) * plotH;

  const buildLinePath = (key: 'income' | 'expense') =>
    data
      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d[key]).toFixed(1)}`)
      .join(' ');

  const buildAreaPath = (key: 'income' | 'expense') => {
    if (data.length === 0) return '';
    const line = buildLinePath(key);
    const lastX = getX(data.length - 1).toFixed(1);
    const firstX = getX(0).toFixed(1);
    const bottomY = (padTop + plotH).toFixed(1);
    return `${line} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  };

  const horizontalRows = 5;

  return (
    <View
      onLayout={(e) => {
        const w = Math.round(e.nativeEvent.layout.width);
        if (w > 40 && Math.abs(w - width) > 2) setWidth(w);
      }}
    >
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="incomeArea" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#6D45A8" stopOpacity="0.14" />
            <Stop offset="100%" stopColor="#6D45A8" stopOpacity="0.01" />
          </LinearGradient>
        </Defs>

        {/* Horizontal grid lines */}
        {Array.from({ length: horizontalRows + 1 }, (_, i) => {
          const y = padTop + (i / horizontalRows) * plotH;
          return (
            <Line
              key={`h-${i}`}
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="#ECE8F4"
              strokeWidth={1}
            />
          );
        })}

        {/* Vertical grid lines */}
        {data.map((_, i) => {
          const x = getX(i);
          return (
            <Line
              key={`v-${i}`}
              x1={x}
              y1={padTop}
              x2={x}
              y2={padTop + plotH}
              stroke="#F0ECF7"
              strokeWidth={1}
            />
          );
        })}

        {/* Shaded income area */}
        {data.length > 0 && <Path d={buildAreaPath('income')} fill="url(#incomeArea)" />}

        {/* Income line */}
        {data.length > 0 && (
          <Path
            d={buildLinePath('income')}
            stroke={colors.primaryDark}
            strokeWidth={2.5}
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* Expense line */}
        {data.length > 0 && (
          <Path
            d={buildLinePath('expense')}
            stroke="#9B86DC"
            strokeWidth={2.2}
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* Data dots */}
        {data.map((d, i) => (
          <React.Fragment key={`dots-${i}`}>
            <Circle
              cx={getX(i)}
              cy={getY(d.income)}
              r={4.2}
              fill={colors.primaryDark}
            />
            <Circle
              cx={getX(i)}
              cy={getY(d.expense)}
              r={4}
              fill="#9B86DC"
            />
          </React.Fragment>
        ))}
      </Svg>

      <View style={[styles.labelsRow, { paddingHorizontal: padLeft - 6 }]}>
        {data.map((d, i) => (
          <Text key={`lbl-${i}`} style={styles.axisLabel} numberOfLines={1}>
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  axisLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
    minWidth: 30,
    textAlign: 'center',
  },
});
