import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AnimatedPressable } from './AnimatedPressable';
import { colors, radius, shadows, spacing, typography } from '../theme';

export interface QuickAction {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
  onPress: () => void;
}

// 2x2 grid of modern frosted glass action tiles.
export const QuickActionGrid: React.FC<{ actions: QuickAction[] }> = ({ actions }) => (
  <View style={styles.grid}>
    {actions.map((action) => (
      <AnimatedPressable key={action.key} onPress={action.onPress} style={styles.tileWrap}>
        <View style={[styles.tile, shadows.card]}>
          <View style={[styles.iconWrap, { backgroundColor: `${action.color}18`, borderColor: `${action.color}30` }]}>
            <Ionicons name={action.icon} size={20} color={action.color} />
          </View>
          <Text style={styles.label}>{action.label}</Text>
        </View>
      </AnimatedPressable>
    ))}
  </View>
);

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm + 2 },
  tileWrap: { width: '48%' },
  tile: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    borderWidth: 1,
  },
  label: { ...typography.bodyBold, color: colors.textPrimary, fontWeight: '700' },
});
