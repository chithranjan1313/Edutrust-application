import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AnimatedPressable } from './AnimatedPressable';
import { colors, radius, shadows, spacing, typography } from '../theme';
import { University } from '../types';

const COUNTRY_FLAGS: Record<string, string> = {
  'United States': '🇺🇸',
  'United Kingdom': '🇬🇧',
  Canada: '🇨🇦',
  Australia: '🇦🇺',
  Germany: '🇩🇪',
  Ireland: '🇮🇪',
  'New Zealand': '🇳🇿',
  Singapore: '🇸🇬',
  France: '🇫🇷',
};

function initials(name: string) {
  return name
    .split(' ')
    .filter((w) => w[0] && w[0] === w[0].toUpperCase() && /[A-Za-z]/.test(w[0]))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function matchColor(score?: number) {
  if (score === undefined) return colors.matchLow;
  if (score >= 75) return colors.primary;
  if (score >= 50) return colors.accentDark;
  return colors.matchLow;
}

interface UniversityCardProps {
  university: University;
  saved?: boolean;
  onToggleSave?: () => void;
  onPress?: () => void;
  width?: number;
}

export const UniversityCard: React.FC<UniversityCardProps> = ({
  university,
  saved,
  onToggleSave,
  onPress,
  width,
}) => {
  const flag = COUNTRY_FLAGS[university.country] ?? '🌍';
  const mColor = matchColor(university.matchScore);

  return (
    <AnimatedPressable onPress={onPress} style={width ? { width } : undefined}>
      <View style={[styles.card, shadows.card]}>
        <View style={styles.topRow}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>{initials(university.name) || '🎓'}</Text>
          </View>
          {university.matchScore !== undefined && (
            <View style={[styles.matchBadge, { backgroundColor: `${mColor}15`, borderColor: `${mColor}45` }]}>
              <Text style={[styles.matchText, { color: mColor }]}>{university.matchScore}% MATCH</Text>
            </View>
          )}
        </View>

        <Text style={styles.name} numberOfLines={2}>
          {university.name}
        </Text>
        <Text style={styles.location}>
          {flag} {university.city}, {university.country}
        </Text>

        {university.courses?.[0] && (
          <View style={styles.courseRow}>
            <Ionicons name="school-outline" size={13} color={colors.textSecondary} />
            <Text style={styles.course} numberOfLines={1}>
              {university.courses[0]}
            </Text>
          </View>
        )}

        <View style={styles.divider} />

        <View style={styles.bottomRow}>
          <View>
            <Text style={styles.metaLabel}>Tuition</Text>
            <Text style={styles.metaValue}>
              {university.currency} {university.tuitionPerYear.toLocaleString()}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.metaLabel}>Rank</Text>
            <Text style={styles.metaValue}>#{university.ranking}</Text>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <AnimatedPressable onPress={onToggleSave} style={styles.saveBtn}>
            <Ionicons
              name={saved ? 'heart' : 'heart-outline'}
              size={18}
              color={saved ? colors.danger : colors.textMuted}
            />
            <Text style={[styles.saveText, saved && { color: colors.danger }]}>
              {saved ? 'Saved' : 'Save'}
            </Text>
          </AnimatedPressable>
          <View style={styles.viewRow}>
            <Text style={styles.viewText}>View Details</Text>
            <Ionicons name="arrow-forward" size={14} color={colors.primaryDark} />
          </View>
        </View>
      </View>
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.borderGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { ...typography.bodyBold, color: colors.primaryDark, fontWeight: '800' },
  matchBadge: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 4 },
  matchText: { ...typography.tiny, fontWeight: '800' },
  name: { ...typography.h3, color: colors.textPrimary, marginBottom: 2, fontWeight: '700' },
  location: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.xs },
  courseRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: spacing.sm },
  course: { ...typography.caption, color: colors.textSecondary, flexShrink: 1 },
  divider: { height: 1, backgroundColor: 'rgba(22, 163, 74, 0.10)', marginVertical: spacing.xs },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs, marginBottom: spacing.sm },
  metaLabel: { ...typography.small, color: colors.textMuted },
  metaValue: { ...typography.bodyBold, color: colors.textPrimary, fontWeight: '700' },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 2 },
  saveBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  saveText: { ...typography.caption, color: colors.textMuted, fontWeight: '600' },
  viewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderGreen,
  },
  viewText: { ...typography.captionBold, color: colors.primaryDark, fontWeight: '700' },
});
