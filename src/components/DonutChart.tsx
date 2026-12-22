import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '../theme/colors';

export interface DonutSegment {
  key: string;
  value: number;
  color: string;
}

interface Props {
  segments: DonutSegment[];
  size?: number;
  strokeWidth?: number;
  centerTitle: string;
  centerValue: string;
}

export const DonutChart: React.FC<Props> = ({
  segments,
  size = 176,
  strokeWidth = 22,
  centerTitle,
  centerValue,
}) => {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.lavenderSoft}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {total > 0 &&
          segments.map((seg) => {
            const fraction = seg.value / total;
            const dashLength = Math.max(0, fraction * circumference - 2);
            const dashOffset = -cumulative * circumference;
            cumulative += fraction;
            return (
              <Circle
                key={seg.key}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dashLength} ${circumference}`}
                strokeDashoffset={dashOffset}
                fill="none"
                rotation="-90"
                origin={`${size / 2}, ${size / 2}`}
              />
            );
          })}
      </Svg>
      <View style={styles.center}>
        <Text style={styles.centerTitle} numberOfLines={1}>
          {centerTitle}
        </Text>
        <Text style={styles.centerValue} numberOfLines={1} adjustsFontSizeToFit>
          {centerValue}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    width: '66%',
    alignItems: 'center',
  },
  centerTitle: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  centerValue: {
    marginTop: 2,
    fontSize: 17,
    color: colors.textPrimary,
    fontWeight: '800',
  },
});
