import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '../theme';

const STATUS_CONFIG: Record<
  string,
  { icon: keyof typeof Ionicons.glyphMap; color: string; label: string }
> = {
  Verified: { icon: 'checkmark-circle', color: colors.success, label: 'Verified' },
  'Pending Verification': { icon: 'time-outline', color: colors.warning, label: 'Under review' },
  Flagged: { icon: 'alert-circle-outline', color: colors.warning, label: 'Needs attention' },
  Rejected: { icon: 'close-circle-outline', color: colors.danger, label: 'Rejected' },
};

export const DocumentStatusCard: React.FC<{
  title: string;
  subtitle: string;
  status: keyof typeof STATUS_CONFIG;
}> = ({ title, subtitle, status }) => {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG['Pending Verification'];
  return (
    <View style={[styles.card, shadows.card]}>
      <View style={[styles.iconWrap, { backgroundColor: `${config.color}17` }]}>
        <Ionicons name={config.icon} size={20} color={config.color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      <Text style={[styles.status, { color: config.color }]}>{config.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  iconWrap: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { ...typography.bodyBold, color: colors.textPrimary },
  subtitle: { ...typography.caption, color: colors.textMuted, textTransform: 'capitalize' },
  status: { ...typography.small, fontWeight: '700' },
});
