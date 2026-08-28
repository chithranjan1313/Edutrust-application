import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ScreenContainer,
  Header,
  Button,
  EmptyState,
  CelebrationBanner,
  StatusPill,
  ProgressBar,
  FadeInView,
} from '../../components';
import { applicationsApi, universitiesApi } from '../../api/endpoints';
import { Application, University } from '../../types';
import { colors, radius, shadows, spacing, typography } from '../../theme';

interface Step {
  label: string;
  status: 'done' | 'active' | 'upcoming';
}

function deriveSteps(app: Application): { steps: Step[]; percent: number } {
  const submitted = app.status !== 'Draft';
  const decided = app.status === 'Offer Issued' || app.status === 'Rejected' || app.status === 'Waitlisted';
  const underReview = app.status === 'Under Review';

  const steps: Step[] = [
    { label: 'Profile', status: 'done' },
    { label: 'Documents', status: 'done' },
    { label: 'SOP', status: app.sopId ? 'done' : submitted ? 'done' : 'active' },
    { label: 'Application', status: submitted ? 'done' : 'active' },
    { label: 'Decision', status: decided ? 'done' : underReview ? 'active' : 'upcoming' },
  ];
  const doneCount = steps.filter((s) => s.status === 'done').length;
  return { steps, percent: Math.round((doneCount / steps.length) * 100) };
}

function nextStepLabel(app: Application): string {
  if (app.status === 'Draft') return 'Submit your application';
  if (app.status === 'Submitted') return 'Awaiting university review';
  if (app.status === 'Under Review') return "We'll notify you the moment there's an update";
  if (app.status === 'Offer Issued') return 'Review and accept your offer';
  if (app.status === 'Waitlisted') return 'Hang tight — spots may open up';
  return 'Explore other universities that match your profile';
}

export default function ApplicationTrackingScreen({ navigation }: any) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [universities, setUniversities] = useState<Record<string, University>>({});

  const load = useCallback(async () => {
    const [apps, recs] = await Promise.all([applicationsApi.list(), universitiesApi.recommend()]);
    setApplications(apps);
    setUniversities(Object.fromEntries(recs.map((u) => [u.id, u])));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <ScreenContainer>
      <Header title="Application tracking" subtitle="Your application journey, at a glance." />
      {applications.length === 0 ? (
        <EmptyState
          icon="paper-plane-outline"
          title="Your application journey starts here"
          subtitle="Shortlist a university and submit your first application."
          ctaLabel="Find Universities"
          onCta={() => navigation.getParent()?.navigate('Universities')}
        />
      ) : (
        <View style={{ gap: spacing.md, paddingBottom: 80 }}>
          {applications.map((app, idx) => {
            const { steps, percent } = deriveSteps(app);
            const uni = universities[app.universityId];
            const course = uni?.courses?.[0];

            return (
              <FadeInView key={app.id} delay={idx * 50}>
                {app.status === 'Offer Issued' && (
                  <View style={{ marginBottom: spacing.sm }}>
                    <CelebrationBanner universityName={app.universityName} courseName={course} />
                  </View>
                )}
                <View style={[styles.card, shadows.card]}>
                  <View style={styles.headerRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.name}>{app.universityName}</Text>
                      {course ? <Text style={styles.course}>{course}</Text> : null}
                    </View>
                    <StatusPill label={app.status} />
                  </View>

                  <View style={styles.progressRow}>
                    <Text style={styles.percentText}>{percent}% Complete</Text>
                    <ProgressBar percent={percent} height={6} />
                  </View>

                  <View style={styles.stepsList}>
                    {steps.map((step) => (
                      <View key={step.label} style={styles.stepRow}>
                        <Ionicons
                          name={
                            step.status === 'done'
                              ? 'checkmark-circle'
                              : step.status === 'active'
                              ? 'ellipse'
                              : 'ellipse-outline'
                          }
                          size={16}
                          color={
                            step.status === 'done'
                              ? colors.primary
                              : step.status === 'active'
                              ? colors.accentDark
                              : colors.textMuted
                          }
                        />
                        <Text
                          style={[
                            styles.stepLabel,
                            step.status === 'upcoming' && { color: colors.textMuted },
                            step.status === 'active' && { color: colors.primaryDark, fontWeight: '800' },
                            step.status === 'done' && { color: colors.textPrimary, fontWeight: '600' },
                          ]}
                        >
                          {step.label}
                        </Text>
                      </View>
                    ))}
                  </View>

                  <View style={styles.nextStepBox}>
                    <Text style={styles.nextStepEyebrow}>NEXT STEP</Text>
                    <Text style={styles.nextStepText}>{nextStepLabel(app)}</Text>
                  </View>

                  <Button
                    title="Continue"
                    variant="outline"
                    onPress={() => navigation.getParent()?.navigate('Universities', { screen: 'UniversityDetail', params: { universityId: app.universityId } })}
                    style={{ marginTop: spacing.sm }}
                  />
                </View>
              </FadeInView>
            );
          })}
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    padding: spacing.md + 2,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm },
  name: { ...typography.h3, color: colors.textPrimary, fontWeight: '800' },
  course: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  progressRow: { marginBottom: spacing.sm + 2, gap: 4 },
  percentText: { ...typography.captionBold, color: colors.primaryDark, fontWeight: '700' },
  stepsList: { gap: spacing.xs + 2, marginBottom: spacing.md },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepLabel: { ...typography.caption, color: colors.textPrimary },
  nextStepBox: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    padding: spacing.sm + 2,
    borderWidth: 1,
    borderColor: colors.borderAccent,
  },
  nextStepEyebrow: { ...typography.tiny, color: colors.accentDeep, marginBottom: 2, fontWeight: '800' },
  nextStepText: { ...typography.caption, color: colors.textPrimary, fontWeight: '700' },
});
