import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, radius } from '../theme';

export const ProgressBar: React.FC<{ percent: number; height?: number; color?: string }> = ({
  percent,
  height = 8,
  color,
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <View style={[styles.track, { height }]}>
      {color ? (
        <View style={[styles.fill, { width: `${clamped}%`, height, backgroundColor: color }]} />
      ) : (
        <LinearGradient
          colors={gradients.ai}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.fill, { width: `${clamped}%`, height }]}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    backgroundColor: 'rgba(22, 163, 74, 0.12)',
    borderRadius: radius.pill,
    overflow: 'hidden',
    width: '100%',
  },
  fill: {
    borderRadius: radius.pill,
  },
});
