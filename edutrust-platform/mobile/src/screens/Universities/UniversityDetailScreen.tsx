import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, FadeInView } from '../../components';
import { applicationsApi, universitiesApi } from '../../api/endpoints';
import { useProfile } from '../../context/ProfileContext';
import { University } from '../../types';
import { colors, radius, shadows, spacing, typography } from '../../theme';
import { deriveAcceptanceRate, deriveDaysLeft, deriveDuration } from '../../utils/presentation';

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

const TABS = ['Overview', 'Courses', 'Requirements', 'Fees', 'Scholarships'] as const;
type Tab = (typeof TABS)[number];

export default function UniversityDetailScreen({ route, navigation }: any) {
  const universityId: string = route.params?.universityId;
  const { profile } = useProfile();
  const [university, setUniversity] = useState<University | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('Overview');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const all = await universitiesApi.recommend();
      setUniversity(all.find((u) => u.id === universityId) ?? null);
      setLoading(false);
    })();
  }, [universityId]);

  if (loading || !university) {
    return (
      <View style={styles.loadingWrap}>
        <Text style={{ color: colors.textMuted }}>{loading ? 'Loading…' : 'University not found.'}</Text>
      </View>
    );
  }

  const flag = COUNTRY_FLAGS[university.country] ?? '🌍';
  const duration = deriveDuration(university.id);
  const acceptanceRate = deriveAcceptanceRate(university.id);
  const daysLeft = deriveDaysLeft(university.id);

  const checkEligibility = () => {
    const cgpaOk = profile.cgpa === undefined || profile.cgpa >= university.minCgpa;
    const englishOk = profile.englishScore === undefined || profile.englishScore >= university.minEnglishScore;
    if (cgpaOk && englishOk) {
      Alert.alert(
        "You're eligible! 🎉",
        `Your profile meets ${university.name}'s minimum CGPA (${university.minCgpa}) and English score (${university.minEnglishScore}) requirements.`
      );
    } else {
      const gaps: string[] = [];
      if (!cgpaOk) gaps.push(`CGPA of at least ${university.minCgpa} (yours: ${profile.cgpa})`);
      if (!englishOk) gaps.push(`English score of at least ${university.minEnglishScore} (yours: ${profile.englishScore})`);
      Alert.alert('A few gaps to close', `This university typically requires:\n\n${gaps.join('\n')}`);
    }
  };

  const applyNow = async () => {
    setSubmitting(true);
    try {
      await applicationsApi.submit(university.id);
      Alert.alert('Application submitted', `Your application to ${university.name} is on its way.`);
      navigation.getParent()?.navigate('Applications');
    } catch {
      Alert.alert('Could not submit', 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Hero */}
        <FadeInView>
          <View style={styles.hero}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>{university.name.slice(0, 2).toUpperCase()}</Text>
            </View>
            <Text style={styles.name}>{university.name}</Text>
            <Text style={styles.location}>
              {flag} {university.city}, {university.country}
            </Text>
            {university.matchScore !== undefined && (
              <View style={styles.matchBadge}>
                <Ionicons name="sparkles" size={12} color={colors.textInverse} />
                <Text style={styles.matchText}>{university.matchScore}% Match</Text>
              </View>
            )}
          </View>
        </FadeInView>

        {/* Stat row */}
        <FadeInView delay={60}>
          <View style={styles.statRow}>
            <StatBox label="Ranking" value={`#${university.ranking}`} />
            <StatBox label="Duration" value={duration} />
            <StatBox label="Acceptance" value={`${acceptanceRate}%`} />
            <StatBox label="Deadline" value={`${daysLeft}d left`} />
          </View>
        </FadeInView>

        {/* Tabs */}
        <View style={styles.tabRow}>
          {TABS.map((t) => (
            <Text
              key={t}
              onPress={() => setTab(t)}
              style={[styles.tab, tab === t && styles.tabActive]}
            >
              {t}
            </Text>
          ))}
        </View>

        <FadeInView key={tab} style={{ minHeight: 180 }}>
          {tab === 'Overview' && (
            <View style={styles.tabContent}>
              <InfoRow icon="school-outline" label="Courses offered" value={university.courses.join(', ')} />
              <InfoRow icon="calendar-outline" label="Intakes" value={university.intakeMonths.join(', ')} />
              <InfoRow icon="time-outline" label="Program duration" value={duration} />
              <InfoRow icon="stats-chart-outline" label="Acceptance rate" value={`${acceptanceRate}%`} />
              {university.matchRationale && university.matchRationale.length > 0 && (
                <View style={styles.rationaleCard}>
                  <Text style={styles.rationaleTitle}>✨ Why this matches you</Text>
                  {university.matchRationale.map((r, i) => (
                    <Text key={i} style={styles.rationaleItem}>• {r}</Text>
                  ))}
                </View>
              )}
            </View>
          )}
          {tab === 'Courses' && (
            <View style={styles.tabContent}>
              {university.courses.map((c) => (
                <View key={c} style={styles.courseCard}>
                  <Ionicons name="book-outline" size={18} color={colors.secondary} />
                  <Text style={styles.courseName}>{c}</Text>
                </View>
              ))}
            </View>
          )}
          {tab === 'Requirements' && (
            <View style={styles.tabContent}>
              <InfoRow icon="ribbon-outline" label="Minimum CGPA" value={String(university.minCgpa)} />
              <InfoRow icon="language-outline" label="Minimum English score" value={String(university.minEnglishScore)} />
              <InfoRow icon="calendar-outline" label="Intake months" value={university.intakeMonths.join(', ')} />
            </View>
          )}
          {tab === 'Fees' && (
            <View style={styles.tabContent}>
              <InfoRow
                icon="cash-outline"
                label="Tuition per year"
                value={`${university.currency} ${university.tuitionPerYear.toLocaleString()}`}
              />
              <InfoRow icon="home-outline" label="Estimated living cost" value={`${university.currency} ${Math.round(university.tuitionPerYear * 0.4).toLocaleString()} / year`} />
            </View>
          )}
          {tab === 'Scholarships' && (
            <View style={styles.tabContent}>
              <Text style={styles.muted}>
                Scholarship matching is coming soon to EduTrust. Ask Edu AI about scholarship options for{' '}
                {university.name} in the meantime.
              </Text>
            </View>
          )}
        </FadeInView>
      </ScrollView>

      {/* Sticky bottom CTA */}
      <View style={[styles.stickyBar, shadows.floating]}>
        <Button title="Check My Eligibility" variant="outline" onPress={checkEligibility} style={{ flex: 1 }} />
        <Button title="Apply Now" onPress={applyNow} loading={submitting} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function InfoRow({ icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={18} color={colors.secondary} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  scrollContent: { paddingBottom: 110 },
  hero: {
    backgroundColor: colors.surface,
    alignItems: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  logoText: { ...typography.h2, color: colors.secondary },
  name: { ...typography.h1, color: colors.textPrimary, textAlign: 'center' },
  location: { ...typography.body, color: colors.textSecondary, marginTop: 4 },
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.secondary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    marginTop: spacing.sm,
  },
  matchText: { ...typography.captionBold, color: colors.textInverse },
  statRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  statBox: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { ...typography.h3, color: colors.textPrimary },
  statLabel: { ...typography.small, color: colors.textMuted },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '600',
    paddingVertical: spacing.sm,
    marginRight: spacing.md,
  },
  tabActive: { color: colors.secondary, borderBottomWidth: 2, borderBottomColor: colors.secondary },
  tabContent: { padding: spacing.md, gap: spacing.md },
  infoRow: { flexDirection: 'row', gap: spacing.sm },
  infoLabel: { ...typography.small, color: colors.textMuted },
  infoValue: { ...typography.bodyBold, color: colors.textPrimary, marginTop: 2 },
  rationaleCard: {
    backgroundColor: colors.aiSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  rationaleTitle: { ...typography.bodyBold, color: colors.textPrimary, marginBottom: 4 },
  rationaleItem: { ...typography.caption, color: colors.textSecondary },
  courseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  courseName: { ...typography.bodyBold, color: colors.textPrimary },
  muted: { ...typography.body, color: colors.textMuted, lineHeight: 21 },
  stickyBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
