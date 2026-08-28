import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { AnimatedPressable } from './AnimatedPressable';
import { colors, radius, shadows, spacing, typography } from '../theme';

export const Chip: React.FC<{ label: string; onPress: () => void; icon?: string }> = ({
  label,
  onPress,
  icon,
}) => (
  <AnimatedPressable onPress={onPress}>
    <Text style={styles.chip}>
      {icon ? `${icon} ` : ''}
      {label}
    </Text>
  </AnimatedPressable>
);

const styles = StyleSheet.create({
  chip: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: '700',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    marginRight: spacing.xs + 2,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    overflow: 'hidden',
    ...shadows.glass,
  },
});
