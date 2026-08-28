import React, { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer, Header, Button, StatusPill, FadeInView } from '../../components';
import { sopApi, aiApi, universitiesApi } from '../../api/endpoints';
import { useProfile } from '../../context/ProfileContext';
import { SOPDraft, ShortlistEntry, University } from '../../types';
import { colors, radius, shadows, spacing, typography } from '../../theme';

const SIMILARITY_THRESHOLD = 15; // matches the < 15% rule in the tech docs
const WIZARD_STEPS = ['University', 'Profile', 'Goals', 'Generate'] as const;

export default function SOPGeneratorScreen() {
  const { profile } = useProfile();
  const [drafts, setDrafts] = useState<SOPDraft[]>([]);
  const [shortlist, setShortlist] = useState<(ShortlistEntry & { university?: University })[]>([]);
  const [wizardStep, setWizardStep] = useState(0);
  const [selectedUniId, setSelectedUniId] = useState<string | undefined>();
  const [goals, setGoals] = useState('');
  const [experience, setExperience] = useState('');
  const [generating, setGenerating] = useState(false);
  const [editingText, setEditingText] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [sops, sl, recs] = await Promise.all([sopApi.list(), universitiesApi.getShortlist(), universitiesApi.recommend()]);
    const byId = new Map(recs.map((u) => [u.id, u]));
    setDrafts(sops);
    setShortlist(sl.map((s) => ({ ...s, university: byId.get(s.universityId) })));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onGenerate = async () => {
    setGenerating(true);
    try {
      await aiApi.generateSop({ universityId: selectedUniId, goals, experience });
      await load();
      setWizardStep(0);
      setGoals('');
      setExperience('');
    } catch {
      Alert.alert('Could not generate SOP', 'Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const onSave = async (draft: SOPDraft) => {
    const content = editingText[draft.id] ?? draft.content;
    setSaving(draft.id);
    try {
      const updated = await sopApi.update(draft.id, content);
      setDrafts((prev) => prev.map((d) => (d.id === draft.id ? updated : d)));
    } finally {
      setSaving(null);
    }
  };

  const canAdvance = wizardStep !== 0 || shortlist.length === 0 || !!selectedUniId;

  return (
    <ScreenContainer>
      <View style={styles.aiHeader}>
        <View style={styles.aiIconWrap}>
          <Ionicons name="sparkles" size={18} color={colors.textOnYellow} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.aiTitle}>AI SOP Generator</Text>
          <Text style={styles.aiSubtitle}>Create a compelling Statement of Purpose in minutes.</Text>
        </View>
      </View>

      {/* Wizard */}
      <View style={[styles.wizardCard, shadows.card]}>
        <View style={styles.stepIndicatorRow}>
          {WIZARD_STEPS.map((label, idx) => (
            <React.Fragment key={label}>
              <View style={styles.stepIndicatorItem}>
                <View
                  style={[
                    styles.stepDot,
                    idx < wizardStep && { backgroundColor: colors.secondary, borderColor: colors.secondary },
                    idx === wizardStep && { backgroundColor: colors.primary, borderColor: colors.primary },
                  ]}
                >
                  <Text style={[styles.stepDotText, idx < wizardStep && { color: colors.textOnGreen }, idx === wizardStep && { color: colors.textOnYellow }]}>
                    {idx + 1}
                  </Text>
                </View>
                <Text style={styles.stepLabel}>{label}</Text>
              </View>
              {idx < WIZARD_STEPS.length - 1 && (
                <View style={[styles.stepLine, idx < wizardStep && { backgroundColor: colors.secondary }]} />
              )}
            </React.Fragment>
          ))}
        </View>

        {wizardStep === 0 && (
          <View style={styles.stepBody}>
            <Text style={styles.stepPrompt}>Which university is this SOP for?</Text>
            {shortlist.length === 0 ? (
              <Text style={styles.muted}>
                No shortlisted universities yet — you can still generate a general-purpose SOP.
              </Text>
            ) : (
              <View style={{ gap: spacing.xs }}>
                {shortlist.map((s) => (
                  <Text
                    key={s.universityId}
                    onPress={() => setSelectedUniId(s.universityId)}
                    style={[styles.uniOption, selectedUniId === s.universityId && styles.uniOptionActive]}
                  >
                    {s.university?.name ?? s.universityId}
                  </Text>
                ))}
              </View>
            )}
          </View>
        )}

        {wizardStep === 1 && (
          <View style={styles.stepBody}>
            <Text style={styles.stepPrompt}>Background summary (from your profile)</Text>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryLine}>🎓 {profile.highestQualification ?? '—'}</Text>
              <Text style={styles.summaryLine}>📊 CGPA {profile.cgpa ?? '—'}</Text>
              <Text style={styles.summaryLine}>🌍 {(profile.preferredCountries ?? []).join(', ') || '—'}</Text>
            </View>
            <Text style={styles.muted}>Edu will weave this into your SOP automatically.</Text>
          </View>
        )}

        {wizardStep === 2 && (
          <View style={styles.stepBody}>
            <Text style={styles.stepPrompt}>What are your goals after this program?</Text>
            <TextInput
              style={styles.wizardInput}
              multiline
              placeholder="e.g. I want to work in AI research and eventually lead a product team…"
              placeholderTextColor={colors.textMuted}
              value={goals}
              onChangeText={setGoals}
            />
          </View>
        )}

        {wizardStep === 3 && (
          <View style={styles.stepBody}>
            <Text style={styles.stepPrompt}>Relevant experience or achievements</Text>
            <TextInput
              style={styles.wizardInput}
              multiline
              placeholder="e.g. Led a team of 4 on a machine-learning capstone project…"
              placeholderTextColor={colors.textMuted}
              value={experience}
              onChangeText={setExperience}
            />
          </View>
        )}

        <View style={styles.wizardActions}>
          {wizardStep > 0 && (
            <Button title="Back" variant="outline" onPress={() => setWizardStep((s) => s - 1)} style={{ flex: 1 }} />
          )}
          {wizardStep < WIZARD_STEPS.length - 1 ? (
            <Button
              title="Next"
              onPress={() => setWizardStep((s) => s + 1)}
              disabled={!canAdvance}
              style={{ flex: 1 }}
            />
          ) : (
            <Button title="Generate My SOP" onPress={onGenerate} loading={generating} style={{ flex: 1 }} />
          )}
        </View>
      </View>

      {generating && (
        <View style={styles.generatingBanner}>
          <Ionicons name="sparkles" size={16} color={colors.secondary} />
          <Text style={styles.generatingText}>Edu is crafting your personalized SOP…</Text>
        </View>
      )}

      {drafts.length > 0 && (
        <Text style={styles.draftsHeading}>Your drafts</Text>
      )}
      {drafts.map((draft, idx) => (
        <FadeInView key={draft.id} delay={idx * 40}>
          <View style={[styles.draftCard, shadows.card]}>
            <View style={styles.rowBetween}>
              <Text style={styles.title}>Draft v{draft.version}</Text>
              <StatusPill label={draft.status} />
            </View>
            <View style={styles.similarityRow}>
              <Text style={styles.similarityLabel}>Similarity score</Text>
              <Text
                style={[
                  styles.similarityValue,
                  { color: draft.similarityScore < SIMILARITY_THRESHOLD ? colors.success : colors.danger },
                ]}
              >
                {draft.similarityScore}%
              </Text>
            </View>
            {draft.similarityScore >= SIMILARITY_THRESHOLD && (
              <Text style={styles.warning}>
                Above the {SIMILARITY_THRESHOLD}% threshold — this draft cannot be attached to an
                application until it's rewritten.
              </Text>
            )}
            <TextInput
              style={styles.textBox}
              multiline
              value={editingText[draft.id] ?? draft.content}
              onChangeText={(text) => setEditingText((prev) => ({ ...prev, [draft.id]: text }))}
            />
            <Button
              title="Save edits"
              variant="outline"
              onPress={() => onSave(draft)}
              loading={saving === draft.id}
              style={{ marginTop: spacing.sm }}
            />
          </View>
        </FadeInView>
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  aiHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg },
  aiIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiTitle: { ...typography.h2, color: colors.textPrimary },
  aiSubtitle: { ...typography.caption, color: colors.textSecondary },
  wizardCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  stepIndicatorRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  stepIndicatorItem: { alignItems: 'center', width: 60 },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepDotText: { ...typography.small, color: colors.textMuted, fontWeight: '700' },
  stepLabel: { ...typography.small, color: colors.textMuted, textAlign: 'center' },
  stepLine: { flex: 1, height: 2, backgroundColor: colors.border, marginHorizontal: -8, marginBottom: 18 },
  stepBody: { minHeight: 140, gap: spacing.sm },
  stepPrompt: { ...typography.bodyBold, color: colors.textPrimary },
  muted: { ...typography.caption, color: colors.textMuted },
  uniOption: {
    ...typography.body,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.sm,
  },
  uniOptionActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight, color: colors.textOnYellow, fontWeight: '700' },
  summaryBox: { backgroundColor: colors.surfaceAlt, borderRadius: radius.sm, padding: spacing.sm, gap: 4 },
  summaryLine: { ...typography.caption, color: colors.textPrimary },
  wizardInput: {
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    padding: spacing.sm,
    minHeight: 90,
    textAlignVertical: 'top',
  },
  wizardActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  generatingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.aiSoft,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  generatingText: { ...typography.caption, color: colors.secondaryDark, fontWeight: '600' },
  draftsHeading: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.sm },
  draftCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  title: { ...typography.bodyBold, color: colors.textPrimary },
  similarityRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  similarityLabel: { ...typography.caption, color: colors.textSecondary },
  similarityValue: { ...typography.bodyBold },
  warning: { ...typography.small, color: colors.danger, marginBottom: spacing.sm },
  textBox: {
    maxHeight: 200,
    minHeight: 100,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 10,
    padding: spacing.sm,
    ...typography.caption,
    color: colors.textPrimary,
    lineHeight: 20,
    textAlignVertical: 'top',
  },
});
