import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AnimatedPressable } from './AnimatedPressable';
import { ProgressBar } from './ProgressBar';
import { colors, radius, shadows, spacing, typography } from '../theme';

interface NextStepCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  progress?: number;
  ctaLabel?: string;
  onPress: () => void;
}

export const NextStepCard: React.FC<NextStepCardProps> = ({
  icon,
  title,
  description,
  progress,
  ctaLabel = 'Continue',
  onPress,
}) => (
  <AnimatedPressable onPress={onPress}>
    <View style={[styles.card, shadows.card]}>
      <View style={styles.topBadgeRow}>
        <View style={styles.badge}>
          <Text style={styles.eyebrow}>YOUR NEXT STEP</Text>
        </View>
      </View>
      <View style={styles.row}>
        <View style={styles.iconWrap}>
          <Ionicons name={icon} size={22} color={colors.primaryDark} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>
        </View>
      </View>
      {progress !== undefined && (
        <View style={{ marginTop: spacing.sm + 2 }}>
          <ProgressBar percent={progress} height={7} />
        </View>
      )}
      <View style={styles.cta}>
        <Text style={styles.ctaText}>{ctaLabel}</Text>
        <Ionicons name="arrow-forward" size={16} color={colors.primaryDark} />
      </View>
    </View>
  </AnimatedPressable>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
  },
  topBadgeRow: { marginBottom: spacing.xs },
  badge: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.borderAccent,
  },
  eyebrow: { ...typography.tiny, color: colors.accentDeep, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm + 2, marginTop: 4 },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.borderGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...typography.h3, color: colors.textPrimary, marginBottom: 3 },
  description: { ...typography.caption, color: colors.textSecondary, lineHeight: 19 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderGreen,
  },
  ctaText: { ...typography.captionBold, color: colors.primaryDark, fontWeight: '700' },
});
