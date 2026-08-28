import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer, Button, CircularProgress, SectionHeader, FadeInView } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { useProfile } from '../../context/ProfileContext';
import { colors, radius, shadows, spacing, typography } from '../../theme';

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

const ACADEMIC_ROWS: { key: any; label: string; format?: (v: any, p?: any) => string }[] = [
  { key: 'highestQualification', label: 'Highest qualification' },
  { key: 'cgpa', label: 'CGPA / percentage', format: (v, p: any) => `${v}${p?.cgpaScale ? ` / ${p.cgpaScale}` : ''}` },
  { key: 'graduationYear', label: 'Graduation year' },
  { key: 'activeBacklogs', label: 'Active backlogs' },
  { key: 'englishTest', label: 'English test' },
  { key: 'englishScore', label: 'English score' },
  { key: 'workExperienceYears', label: 'Work experience (yrs)' },
];

const PLAN_ROWS: { key: any; label: string; format?: (v: any) => string }[] = [
  { key: 'preferredIntake', label: 'Preferred intake' },
  { key: 'budgetMin', label: 'Budget min' },
  { key: 'budgetMax', label: 'Budget max' },
];

export default function ProfileScreen({ navigation }: any) {
  const { profile, completeness } = useProfile();
  const { user } = useAuth();
  const firstName = (profile.fullName ?? user?.name ?? '').split(' ')[0] || 'S';
  const countries: string[] = profile.preferredCountries ?? [];
  const courses: string[] = profile.preferredCourses ?? [];

  return (
    <ScreenContainer style={{ padding: 0 }}>
      <View style={styles.hero}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{firstName[0]?.toUpperCase()}</Text>
        </View>
        <Text style={styles.name}>{profile.fullName ?? user?.name}</Text>
        <Text style={styles.subtitle}>{profile.highestQualification ?? 'Aspiring student'}</Text>

        {(countries.length > 0 || courses.length > 0) && (
          <View style={styles.targetRow}>
            {countries.map((c) => (
              <View key={c} style={styles.targetPill}>
                <Text style={styles.targetPillText}>
                  {COUNTRY_FLAGS[c] ?? '🌍'} {c}
                </Text>
              </View>
            ))}
            {courses[0] && (
              <View style={styles.targetPill}>
                <Text style={styles.targetPillText}>🎓 {courses[0]}</Text>
              </View>
            )}
          </View>
        )}
      </View>

      <View style={styles.content}>
        <FadeInView>
          <View style={[styles.completenessCard, shadows.card]}>
            <CircularProgress percent={completeness} size={72} strokeWidth={7} />
            <View style={{ flex: 1 }}>
              <Text style={styles.completenessTitle}>Profile completion</Text>
              <Text style={styles.completenessSubtitle}>
                {completeness >= 100
                  ? 'Your profile is complete — great matches await.'
                  : 'Chat with Edu to fill in the rest.'}
              </Text>
            </View>
          </View>
        </FadeInView>

        <FadeInView delay={60}>
          <SectionHeader title="Academic background" />
          <View style={[styles.sectionCard, shadows.card]}>
            {ACADEMIC_ROWS.map((row) => (
              <InfoRow key={row.key} row={row} profile={profile} />
            ))}
          </View>
        </FadeInView>

        <FadeInView delay={100}>
          <SectionHeader title="Study plan" />
          <View style={[styles.sectionCard, shadows.card]}>
            {PLAN_ROWS.map((row) => (
              <InfoRow key={row.key} row={row} profile={profile} />
            ))}
          </View>
        </FadeInView>

        <Button
          title="Edit profile"
          variant="outline"
          onPress={() => navigation.navigate('EditProfile')}
          style={{ marginTop: spacing.sm }}
        />
      </View>
    </ScreenContainer>
  );
}

function InfoRow({ row, profile }: { row: any; profile: any }) {
  const raw = profile[row.key];
  const display =
    raw === undefined || raw === null || raw === '' ? '—' : row.format ? row.format(raw, profile) : String(raw);
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{row.label}</Text>
      <Text style={styles.value}>{display}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  avatarText: { ...typography.display, color: colors.textOnYellow },
  name: { ...typography.h1, color: colors.textPrimary },
  subtitle: { ...typography.body, color: colors.textSecondary, marginTop: 2 },
  targetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.md, justifyContent: 'center' },
  targetPill: {
    backgroundColor: colors.secondarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
  },
  targetPillText: { ...typography.caption, color: colors.secondary, fontWeight: '600' },
  content: { padding: spacing.md, gap: spacing.lg },
  completenessCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  completenessTitle: { ...typography.bodyBold, color: colors.textPrimary },
  completenessSubtitle: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  label: { ...typography.caption, color: colors.textSecondary, flex: 1 },
  value: { ...typography.bodyBold, color: colors.textPrimary, flex: 1, textAlign: 'right' },
});
