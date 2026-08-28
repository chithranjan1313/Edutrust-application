import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, ProgressBar, FadeInView } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { useProfile } from '../../context/ProfileContext';
import { colors, spacing, typography, radius, shadows } from '../../theme';
import { StudentProfile } from '../../types';

type StageId =
  | 'personal'
  | 'academic'
  | 'english'
  | 'preferences'
  | 'financial'
  | 'experience'
  | 'goals';

const STAGES: { id: StageId; title: string; edu: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'personal', title: 'Personal', edu: "Let's start with the basics 👋", icon: 'person-outline' },
  { id: 'academic', title: 'Academic', edu: "Let's understand your academic background 🎓", icon: 'school-outline' },
  { id: 'english', title: 'English', edu: 'How about your English proficiency? 🗣️', icon: 'language-outline' },
  { id: 'preferences', title: 'Study prefs', edu: 'Where and what would you like to study? ✈️', icon: 'globe-outline' },
  { id: 'financial', title: 'Financial', edu: "Let's talk budget and funding 💰", icon: 'wallet-outline' },
  { id: 'experience', title: 'Experience', edu: 'Any work experience to highlight? 💼', icon: 'briefcase-outline' },
  { id: 'goals', title: 'Goals', edu: 'What are you aiming for? 🎯', icon: 'flag-outline' },
];

const YEAR_OPTIONS = [2023, 2024, 2025, 2026, 2027, 2028];
const BACKLOG_OPTIONS = [
  { label: 'No backlogs', value: 0 },
  { label: '1–2', value: 2 },
  { label: '3–5', value: 4 },
  { label: '5+', value: 6 },
];
const ENGLISH_TESTS = ['IELTS', 'TOEFL', 'PTE', 'Duolingo', 'None'] as const;
const COUNTRIES = [
  { flag: '🇺🇸', name: 'USA' },
  { flag: '🇬🇧', name: 'UK' },
  { flag: '🇨🇦', name: 'Canada' },
  { flag: '🇦🇺', name: 'Australia' },
  { flag: '🇩🇪', name: 'Germany' },
  { flag: '🇮🇪', name: 'Ireland' },
];
const INTAKES = ['Fall 2026', 'Spring 2027', 'Fall 2027', 'Spring 2028'];
const COURSES = ['Computer Science', 'Data Science', 'MBA', 'Business Analytics', 'Engineering', 'Other'];
const BUDGETS = [
  { label: 'Under $20k', min: 0, max: 20000 },
  { label: '$20k–$40k', min: 20000, max: 40000 },
  { label: '$40k–$60k', min: 40000, max: 60000 },
  { label: '$60k+', min: 60000, max: 120000 },
];

function SelectCard({
  label,
  selected,
  onPress,
  emoji,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  emoji?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.card, selected && styles.cardSelected, shadows.card]}
    >
      {emoji ? <Text style={styles.cardEmoji}>{emoji}</Text> : null}
      <Text style={[styles.cardLabel, selected && styles.cardLabelSelected]}>{label}</Text>
      {selected ? (
        <Ionicons name="checkmark-circle" size={20} color={colors.secondary} style={styles.check} />
      ) : null}
    </Pressable>
  );
}

export default function OnboardingScreen({ navigation }: any) {
  const { user, logout } = useAuth();
  const { profile, completeness, updateProfile } = useProfile();
  const [stageIndex, setStageIndex] = useState(0);
  const [saving, setSaving] = useState(false);

  // Local draft so we can batch save
  const [draft, setDraft] = useState<Partial<StudentProfile>>({
    fullName: profile.fullName,
    highestQualification: profile.highestQualification,
    graduationYear: profile.graduationYear,
    cgpa: profile.cgpa,
    activeBacklogs: profile.activeBacklogs,
    englishTest: profile.englishTest,
    englishScore: profile.englishScore,
    preferredCountries: profile.preferredCountries ?? [],
    preferredCourses: profile.preferredCourses ?? [],
    preferredIntake: profile.preferredIntake,
    budgetMin: profile.budgetMin,
    budgetMax: profile.budgetMax,
    workExperienceYears: profile.workExperienceYears,
    notes: profile.notes,
  });

  const stage = STAGES[stageIndex];
  const progressPct = Math.round(((stageIndex + 1) / STAGES.length) * 100);

  const patch = (p: Partial<StudentProfile>) => setDraft((d) => ({ ...d, ...p }));

  const saveAndNext = async () => {
    setSaving(true);
    try {
      await updateProfile(draft);
    } catch {
      // keep local progress
    } finally {
      setSaving(false);
    }
    if (stageIndex < STAGES.length - 1) {
      setStageIndex((i) => i + 1);
    } else {
      navigation.replace('Main');
    }
  };

  const skip = () => navigation.replace('Main');

  const firstName = (profile.fullName ?? user?.name ?? '').split(' ')[0] || 'there';

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <Text style={styles.topTitle}>Your profile</Text>
        <TouchableOpacity onPress={logout}>
          <Text style={styles.logout}>Log out</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.progressWrap}>
        <ProgressBar percent={progressPct} />
        <Text style={styles.progressLabel}>{progressPct}% · Stage {stageIndex + 1} of {STAGES.length}</Text>
      </View>

      {/* Stage pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.stageScroll} contentContainerStyle={styles.stageRow}>
        {STAGES.map((s, i) => {
          const done = i < stageIndex;
          const active = i === stageIndex;
          return (
            <View
              key={s.id}
              style={[
                styles.stagePill,
                done && styles.stageDone,
                active && styles.stageActive,
              ]}
            >
              <Text style={[styles.stagePillText, (done || active) && styles.stagePillTextOn]}>
                {done ? '✓ ' : ''}{s.title}
              </Text>
            </View>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {/* Edu character */}
        <FadeInView>
          <View style={styles.eduRow}>
            <View style={styles.eduAvatar}>
              <Text style={styles.eduEmoji}>🤖</Text>
            </View>
            <View style={styles.eduBubble}>
              <Text style={styles.eduName}>Edu</Text>
              <Text style={styles.eduMsg}>{stage.edu}</Text>
            </View>
          </View>
        </FadeInView>

        {stage.id === 'personal' && (
          <View>
            <Text style={styles.hint}>Hi {firstName}! Confirm or update your name.</Text>
            <Text style={styles.fieldLabel}>Full name</Text>
            <Text style={styles.readOnly}>{draft.fullName || user?.name || '—'}</Text>
            <Text style={styles.hintSmall}>You can edit this later in Profile.</Text>
          </View>
        )}

        {stage.id === 'academic' && (
          <View>
            <Text style={styles.fieldLabel}>Highest qualification</Text>
            <View style={styles.grid}>
              {["Bachelor's", "Master's", 'Diploma', 'Other'].map((q) => (
                <SelectCard
                  key={q}
                  label={q}
                  selected={draft.highestQualification === q}
                  onPress={() => patch({ highestQualification: q })}
                />
              ))}
            </View>
            <Text style={styles.fieldLabel}>Graduation year</Text>
            <View style={styles.grid}>
              {YEAR_OPTIONS.map((y) => (
                <SelectCard
                  key={y}
                  label={String(y)}
                  selected={draft.graduationYear === y}
                  onPress={() => patch({ graduationYear: y })}
                />
              ))}
            </View>
            <Text style={styles.fieldLabel}>Active backlogs</Text>
            <View style={styles.grid}>
              {BACKLOG_OPTIONS.map((b) => (
                <SelectCard
                  key={b.label}
                  label={b.label}
                  selected={draft.activeBacklogs === b.value}
                  onPress={() => patch({ activeBacklogs: b.value })}
                />
              ))}
            </View>
          </View>
        )}

        {stage.id === 'english' && (
          <View>
            <Text style={styles.fieldLabel}>English test</Text>
            <View style={styles.grid}>
              {ENGLISH_TESTS.map((t) => (
                <SelectCard
                  key={t}
                  label={t}
                  selected={draft.englishTest === t}
                  onPress={() => patch({ englishTest: t })}
                />
              ))}
            </View>
          </View>
        )}

        {stage.id === 'preferences' && (
          <View>
            <Text style={styles.fieldLabel}>Preferred countries</Text>
            <View style={styles.grid}>
              {COUNTRIES.map((c) => {
                const selected = (draft.preferredCountries ?? []).includes(c.name);
                return (
                  <SelectCard
                    key={c.name}
                    label={c.name}
                    emoji={c.flag}
                    selected={selected}
                    onPress={() => {
                      const cur = draft.preferredCountries ?? [];
                      const next = selected ? cur.filter((x) => x !== c.name) : [...cur, c.name];
                      patch({ preferredCountries: next });
                    }}
                  />
                );
              })}
            </View>
            <Text style={styles.fieldLabel}>Preferred course / field</Text>
            <View style={styles.grid}>
              {COURSES.map((c) => {
                const selected = (draft.preferredCourses ?? []).includes(c);
                return (
                  <SelectCard
                    key={c}
                    label={c}
                    selected={selected}
                    onPress={() => {
                      const cur = draft.preferredCourses ?? [];
                      const next = selected ? cur.filter((x) => x !== c) : [...cur, c];
                      patch({ preferredCourses: next });
                    }}
                  />
                );
              })}
            </View>
            <Text style={styles.fieldLabel}>Preferred intake</Text>
            <View style={styles.grid}>
              {INTAKES.map((i) => (
                <SelectCard
                  key={i}
                  label={i}
                  selected={draft.preferredIntake === i}
                  onPress={() => patch({ preferredIntake: i })}
                />
              ))}
            </View>
          </View>
        )}

        {stage.id === 'financial' && (
          <View>
            <Text style={styles.fieldLabel}>Annual budget (USD)</Text>
            <View style={styles.grid}>
              {BUDGETS.map((b) => (
                <SelectCard
                  key={b.label}
                  label={b.label}
                  selected={draft.budgetMin === b.min && draft.budgetMax === b.max}
                  onPress={() => patch({ budgetMin: b.min, budgetMax: b.max, budgetCurrency: 'USD' })}
                />
              ))}
            </View>
          </View>
        )}

        {stage.id === 'experience' && (
          <View>
            <Text style={styles.fieldLabel}>Work experience</Text>
            <View style={styles.grid}>
              {[
                { label: 'None', value: 0 },
                { label: '< 1 year', value: 0.5 },
                { label: '1–3 years', value: 2 },
                { label: '3+ years', value: 4 },
              ].map((o) => (
                <SelectCard
                  key={o.label}
                  label={o.label}
                  selected={draft.workExperienceYears === o.value}
                  onPress={() => patch({ workExperienceYears: o.value })}
                />
              ))}
            </View>
          </View>
        )}

        {stage.id === 'goals' && (
          <View>
            <Text style={styles.fieldLabel}>Study-abroad objective</Text>
            <View style={styles.grid}>
              {['Career growth', 'Research', 'Immigration pathway', 'Higher studies', 'Other'].map((g) => (
                <SelectCard
                  key={g}
                  label={g}
                  selected={(draft.notes ?? '').includes(g)}
                  onPress={() => patch({ notes: g })}
                />
              ))}
            </View>
            <Text style={styles.hintSmall}>
              You can refine goals anytime with Edu in the AI chat.
            </Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={stageIndex === STAGES.length - 1 ? 'Finish profile' : 'Continue'}
          onPress={saveAndNext}
          loading={saving}
        />
        <TouchableOpacity onPress={skip} style={styles.skip}>
          <Text style={styles.skipText}>Skip for now</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => navigation.replace('Main')}
          style={styles.chatLink}
        >
          <Text style={styles.chatLinkText}>Prefer chatting with Edu? Open AI chat →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  topTitle: { ...typography.h3, color: colors.textPrimary },
  logout: { ...typography.captionBold, color: colors.secondary },
  progressWrap: { paddingHorizontal: spacing.lg, marginBottom: spacing.sm },
  progressLabel: { ...typography.small, color: colors.textMuted, marginTop: 6 },
  stageScroll: { maxHeight: 44, marginBottom: spacing.sm },
  stageRow: { paddingHorizontal: spacing.lg, gap: 8, alignItems: 'center' },
  stagePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stageDone: { backgroundColor: colors.secondarySoft, borderColor: colors.secondary },
  stageActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  stagePillText: { ...typography.small, color: colors.textMuted },
  stagePillTextOn: { color: colors.textPrimary, fontWeight: '700' },
  body: { paddingHorizontal: spacing.lg, paddingBottom: 160 },
  eduRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg, alignItems: 'flex-start' },
  eduAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eduEmoji: { fontSize: 24 },
  eduBubble: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  eduName: { ...typography.captionBold, color: colors.secondary, marginBottom: 2 },
  eduMsg: { ...typography.body, color: colors.textPrimary, lineHeight: 22 },
  fieldLabel: {
    ...typography.captionBold,
    color: colors.textSecondary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  hint: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.sm },
  hintSmall: { ...typography.small, color: colors.textMuted, marginTop: spacing.sm },
  readOnly: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    backgroundColor: colors.secondarySoft,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: {
    minWidth: '45%',
    flexGrow: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  cardEmoji: { fontSize: 18 },
  cardLabel: { ...typography.bodyBold, color: colors.textPrimary, flex: 1 },
  cardLabelSelected: { color: colors.textOnYellow },
  check: {},
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  skip: { alignItems: 'center', marginTop: spacing.md },
  skipText: { ...typography.bodyBold, color: colors.textSecondary },
  chatLink: { alignItems: 'center', marginTop: spacing.sm },
  chatLinkText: { ...typography.caption, color: colors.secondary },
});
