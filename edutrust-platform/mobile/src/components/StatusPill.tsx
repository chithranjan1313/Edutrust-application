import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme';

const STATUS_COLORS: Record<string, string> = {
  Verified: colors.success,
  'Offer Issued': colors.success,
  Approved: colors.success,
  Final: colors.success,
  A: colors.bandA,
  Flagged: colors.warning,
  'Under Review': colors.warning,
  'Pending Verification': colors.warning,
  Pending: colors.warning,
  Draft: colors.warning,
  B: colors.bandB,
  Rejected: colors.danger,
  Required: colors.danger,
  C: colors.bandC,
  Submitted: colors.secondaryDark,
  Waitlisted: colors.warning,
};

export const StatusPill: React.FC<{ label: string; icon?: string }> = ({ label, icon }) => {
  const color = STATUS_COLORS[label] ?? colors.textMuted;
  return (
    <View style={[styles.pill, { backgroundColor: `${color}16`, borderColor: `${color}40` }]}>
      <Text style={[styles.text, { color }]}>
        {icon ? `${icon} ` : ''}
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  text: { ...typography.captionBold, fontWeight: '700' },
});
