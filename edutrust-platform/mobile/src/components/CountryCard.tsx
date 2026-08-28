import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AnimatedPressable } from './AnimatedPressable';
import { colors, radius, shadows, spacing, typography } from '../theme';

export const CountryCard: React.FC<{
  flag: string;
  name: string;
  selected?: boolean;
  onPress?: () => void;
}> = ({ flag, name, selected, onPress }) => (
  <AnimatedPressable onPress={onPress}>
    <View style={[styles.card, shadows.glass, selected && [styles.cardSelected, shadows.greenGlow]]}>
      <Text style={styles.flag}>{flag}</Text>
      <Text style={[styles.name, selected && styles.nameSelected]}>{name}</Text>
    </View>
  </AnimatedPressable>
);

const styles = StyleSheet.create({
  card: {
    width: 86,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  cardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.accentSoft,
  },
  flag: { fontSize: 30, marginBottom: spacing.xs },
  name: { ...typography.caption, color: colors.textSecondary, fontWeight: '700' },
  nameSelected: { color: colors.primaryDark, fontWeight: '800' },
});
