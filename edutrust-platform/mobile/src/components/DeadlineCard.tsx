import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '../theme';

interface DeadlineCardProps {
  universityName: string;
  courseName?: string;
  daysLeft: number;
}

function urgencyColor(daysLeft: number) {
  if (daysLeft <= 3) return colors.danger;
  if (daysLeft <= 10) return colors.warning;
  return colors.primary;
}

export const DeadlineCard: React.FC<DeadlineCardProps> = ({ universityName, courseName, daysLeft }) => {
  const color = urgencyColor(daysLeft);
  return (
    <View style={[styles.card, shadows.card, { borderColor: `${color}40` }]}>
      <View style={styles.headerRow}>
        <Ionicons name="alarm-outline" size={15} color={color} />
        <Text style={[styles.eyebrow, { color }]}>APPLICATION DEADLINE</Text>
      </View>
      <Text style={styles.name} numberOfLines={1}>{universityName}</Text>
      {courseName ? <Text style={styles.course} numberOfLines={1}>{courseName}</Text> : null}
      <View style={[styles.countdownPill, { backgroundColor: `${color}18`, borderColor: `${color}35` }]}>
        <Text style={[styles.countdownText, { color }]}>
          {daysLeft <= 0 ? 'Due today' : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1.2,
    width: 220,
    marginRight: spacing.sm,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: spacing.xs },
  eyebrow: { ...typography.tiny, fontWeight: '800' },
  name: { ...typography.bodyBold, color: colors.textPrimary, fontWeight: '700' },
  course: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.sm },
  countdownPill: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    marginTop: spacing.xs,
    borderWidth: 1,
  },
  countdownText: { ...typography.captionBold, fontWeight: '700' },
});
