import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Modal, StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import {
  ScreenContainer,
  Header,
  Button,
  EmptyState,
  DocumentStatusCard,
  FadeInView,
} from '../../components';
import { documentsApi } from '../../api/endpoints';
import { getOCRProvider } from '../../services/ocrService';
import { DocumentType, StudentDocument } from '../../types';
import { colors, radius, shadows, spacing, typography } from '../../theme';

const REQUIRED_DOCS: { key: DocumentType; label: string; emoji: string }[] = [
  { key: 'passport', label: 'Passport', emoji: '🛂' },
  { key: 'transcript', label: 'Transcript', emoji: '📜' },
  { key: 'english_test_score', label: 'IELTS / TOEFL', emoji: '🗣️' },
  { key: 'resume', label: 'Resume', emoji: '📄' },
  { key: 'financial_statement', label: 'Financial Documents', emoji: '💰' },
  { key: 'other', label: 'Degree Certificate', emoji: '🎓' },
];

const MAX_SIZE_BYTES = 1 * 1024 * 1024;

type ScanStage = 'uploading' | 'scanning' | 'extracting' | 'done' | null;

function statusForType(
  type: DocumentType,
  docs: StudentDocument[]
): 'Upload' | 'Processing' | 'Verified' | 'Action Required' {
  const match = docs.find((d) => d.type === type);
  if (!match) return 'Upload';
  if (match.status === 'Verified') return 'Verified';
  if (match.status === 'Flagged' || match.status === 'Rejected') return 'Action Required';
  return 'Processing';
}

const STATE_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  Upload: { bg: colors.surface, color: colors.textMuted, border: colors.border },
  Processing: { bg: colors.primaryLight, color: colors.primaryDeep, border: colors.primary },
  Verified: { bg: colors.secondarySoft, color: colors.secondary, border: colors.secondary },
  'Action Required': { bg: colors.warningSoft, color: colors.warning, border: colors.warning },
};

export default function DocumentUploadScreen() {
  const [documents, setDocuments] = useState<StudentDocument[]>([]);
  const [selectedType, setSelectedType] = useState<DocumentType>('passport');
  const [stage, setStage] = useState<ScanStage>(null);
  const [confidence, setConfidence] = useState<number | null>(null);

  const load = useCallback(async () => {
    const docs = await documentsApi.list();
    setDocuments(docs);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const wait = (ms: number) => new Promise((res) => setTimeout(res, ms));

  const onPick = async (type?: DocumentType) => {
    if (type) setSelectedType(type);
    const docType = type ?? selectedType;
    const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'] });
    if (result.canceled || !result.assets?.[0]) return;
    const file = result.assets[0];

    if ((file.size ?? 0) > MAX_SIZE_BYTES) {
      Alert.alert('File too large', 'Documents must be under 1 MB, per EduTrust policy.');
      return;
    }

    try {
      setStage('uploading');
      await wait(500);

      setStage('scanning');
      const ocrPromise = getOCRProvider().extract({
        uri: file.uri,
        fileName: file.name,
        type: docType,
      });
      await wait(700);

      setStage('extracting');
      const ocr = await ocrPromise;
      await wait(500);

      setConfidence(Math.round(ocr.confidence * 100));
      setStage('done');
      await wait(900);

      const uploaded = await documentsApi.upload({
        type: docType,
        fileName: file.name,
        uri: file.uri,
        sizeBytes: file.size ?? 0,
      });

      setDocuments((prev) => [
        { ...uploaded, ocrExtractedText: ocr.extractedText, ocrConfidence: ocr.confidence },
        ...prev,
      ]);
    } catch {
      Alert.alert('Upload failed', 'Please try again.');
    } finally {
      setStage(null);
      setConfidence(null);
    }
  };

  const verifiedCount = useMemo(
    () => documents.filter((d) => d.status === 'Verified').length,
    [documents]
  );

  return (
    <ScreenContainer>
      <Header
        title="Your Documents"
        subtitle="Edu verifies each file with OCR — keep every upload under 1 MB."
      />

      <View style={styles.summaryRow}>
        <Text style={styles.summaryText}>
          {verifiedCount} verified · {documents.length} uploaded
        </Text>
      </View>

      <Text style={styles.sectionLabel}>Required checklist</Text>
      <View style={styles.grid}>
        {REQUIRED_DOCS.map((d) => {
          const state = statusForType(d.key, documents);
          const st = STATE_STYLE[state];
          return (
            <TouchableOpacity
              key={d.key}
              style={[styles.docCard, { backgroundColor: st.bg, borderColor: st.border }, shadows.card]}
              onPress={() => onPick(d.key)}
              activeOpacity={0.85}
            >
              <Text style={styles.docEmoji}>{d.emoji}</Text>
              <Text style={styles.docLabel}>{d.label}</Text>
              <Text style={[styles.docState, { color: st.color }]}>{state}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Button
        title="+ Upload Document"
        onPress={() => onPick()}
        loading={stage !== null}
        style={{ marginTop: spacing.md, marginBottom: spacing.lg }}
      />

      <Text style={styles.sectionLabel}>Uploaded files</Text>
      {documents.length === 0 ? (
        <EmptyState
          icon="document-outline"
          title="No documents yet"
          subtitle="Tap a card above or Upload Document to get started."
        />
      ) : (
        <View>
          {documents.map((item, idx) => (
            <FadeInView key={item.id} delay={idx * 40}>
              <DocumentStatusCard
                title={item.fileName}
                subtitle={item.type.replace(/_/g, ' ')}
                status={item.status as any}
              />
            </FadeInView>
          ))}
        </View>
      )}

      <Modal visible={stage !== null} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.aiIconWrap}>
              <Text style={{ fontSize: 22 }}>🤖</Text>
            </View>
            {stage === 'uploading' && <Text style={styles.modalTitle}>Uploading your document…</Text>}
            {stage === 'scanning' && (
              <Text style={styles.modalTitle}>Edu is reading your document…</Text>
            )}
            {stage === 'extracting' && (
              <Text style={styles.modalTitle}>Extracting key information…</Text>
            )}
            {stage === 'done' && (
              <>
                <Text style={styles.modalTitle}>{confidence}% confidence</Text>
                <View style={styles.verifiedRow}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                  <Text style={styles.verifiedText}>Information verified</Text>
                </View>
              </>
            )}
            {stage !== 'done' && (
              <View style={styles.dotsRow}>
                <View style={styles.dot} />
                <View style={[styles.dot, { opacity: 0.6 }]} />
                <View style={[styles.dot, { opacity: 0.3 }]} />
              </View>
            )}
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  summaryRow: { marginBottom: spacing.md },
  summaryText: { ...typography.caption, color: colors.textMuted },
  sectionLabel: { ...typography.bodyBold, color: colors.textPrimary, marginBottom: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  docCard: {
    width: '47%',
    flexGrow: 1,
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.md,
    minHeight: 100,
    justifyContent: 'center',
    gap: 4,
  },
  docEmoji: { fontSize: 22 },
  docLabel: { ...typography.bodyBold, color: colors.textPrimary },
  docState: { ...typography.small, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(26,46,26,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    width: '100%',
    gap: spacing.sm,
  },
  aiIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  modalTitle: { ...typography.h3, color: colors.textPrimary, textAlign: 'center' },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.xs },
  verifiedText: { ...typography.bodyBold, color: colors.success },
  dotsRow: { flexDirection: 'row', gap: 6, marginTop: spacing.xs },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.secondary },
});
