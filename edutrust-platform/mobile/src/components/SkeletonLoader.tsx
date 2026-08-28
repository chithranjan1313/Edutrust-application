import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius, shadows, spacing } from '../theme';

// Simple pulsing-opacity skeleton block — no extra dependency needed.
export const SkeletonBlock: React.FC<{ style?: ViewStyle }> = ({ style }) => {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 650, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 650, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return <Animated.View style={[styles.block, { opacity }, style]} />;
};

export const UniversityCardSkeleton: React.FC = () => (
  <View style={[styles.card, shadows.card]}>
    <SkeletonBlock style={{ width: 44, height: 44, borderRadius: 14, marginBottom: spacing.sm }} />
    <SkeletonBlock style={{ width: '80%', height: 16, marginBottom: spacing.xs }} />
    <SkeletonBlock style={{ width: '50%', height: 12, marginBottom: spacing.md }} />
    <SkeletonBlock style={{ width: '100%', height: 36, borderRadius: radius.sm }} />
  </View>
);

export const DashboardSkeleton: React.FC = () => (
  <View>
    <SkeletonBlock style={{ width: '60%', height: 24, marginBottom: spacing.md }} />
    <SkeletonBlock style={{ width: '100%', height: 120, borderRadius: radius.lg, marginBottom: spacing.md }} />
    <SkeletonBlock style={{ width: '100%', height: 90, borderRadius: radius.lg }} />
  </View>
);

const styles = StyleSheet.create({
  block: { backgroundColor: colors.border, borderRadius: radius.sm },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    width: 200,
    marginRight: spacing.sm,
  },
});
