import React, { useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer, ChatBubble, ProgressBar, Chip } from '../../components';
import { useChat } from '../../context/ChatContext';
import { colors, radius, shadows, spacing, typography } from '../../theme';

const SUGGESTED_PROMPTS = [
  'Find universities for me',
  'Which country suits my profile?',
  'Check my eligibility',
  'Help me write my SOP',
  'What documents do I need?',
  'How much should I budget?',
];

export default function EduChatScreen() {
  const { agentName, messages, isSending, escalated, completeness, sendMessage } = useChat();
  const [draft, setDraft] = useState('');
  const listRef = useRef<FlatList>(null);

  const onSend = async (overrideText?: string) => {
    const text = overrideText ?? draft;
    if (!text.trim()) return;
    setDraft('');
    await sendMessage(text);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const showSuggestions = messages.length <= 2;

  return (
    <ScreenContainer scroll={false} keyboardAvoiding style={{ padding: 0 }}>
      <View style={[styles.header, shadows.glass]}>
        <View style={[styles.headerIconWrap, shadows.accentGlow]}>
          <Ionicons name="sparkles" size={18} color="#0F2E1B" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{agentName} AI</Text>
          <Text style={styles.headerSubtitle}>Your personal study-abroad assistant</Text>
        </View>
      </View>

      <View style={styles.progressWrap}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>Profile completeness</Text>
          <Text style={styles.progressPercent}>{completeness}%</Text>
        </View>
        <ProgressBar percent={completeness} />
        {escalated && (
          <Text style={styles.escalationNote}>
            🧑‍💼 A human counselor has been notified and will follow up on this conversation.
          </Text>
        )}
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ChatBubble message={item} agentName={agentName} />}
        contentContainerStyle={styles.listContent}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListFooterComponent={
          isSending ? (
            <View style={styles.typingRow}>
              <View style={styles.typingDot} />
              <View style={[styles.typingDot, { opacity: 0.6 }]} />
              <View style={[styles.typingDot, { opacity: 0.3 }]} />
            </View>
          ) : null
        }
      />

      {showSuggestions && (
        <FlatList
          horizontal
          data={SUGGESTED_PROMPTS}
          keyExtractor={(p) => p}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
          renderItem={({ item }) => <Chip label={item} onPress={() => onSend(item)} />}
        />
      )}

      <View style={styles.inputRow}>
        <View style={[styles.inputPill, shadows.glass]}>
          <TextInput
            style={styles.input}
            placeholder={`Message ${agentName}...`}
            placeholderTextColor={colors.textMuted}
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={() => onSend()}
            returnKeyType="send"
            multiline
          />
        </View>
        <TouchableOpacity
          style={[styles.sendButton, !draft.trim() && styles.sendButtonDisabled, shadows.accentGlow]}
          onPress={() => onSend()}
          disabled={!draft.trim() || isSending}
        >
          <Ionicons name="arrow-up" size={20} color="#0F2E1B" />
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.90)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(22, 163, 74, 0.12)',
  },
  headerIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
  },
  headerTitle: { ...typography.h3, color: colors.textPrimary, fontWeight: '800' },
  headerSubtitle: { ...typography.caption, color: colors.textSecondary },
  progressWrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.70)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(22, 163, 74, 0.10)',
  },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xs },
  progressLabel: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  progressPercent: { ...typography.caption, color: colors.primaryDark, fontWeight: '800' },
  escalationNote: { ...typography.small, color: colors.warning, marginTop: spacing.sm },
  listContent: { padding: spacing.md, flexGrow: 1, paddingBottom: 80 },
  typingRow: { flexDirection: 'row', gap: 4, paddingLeft: spacing.xs, paddingTop: 4 },
  typingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
  chipsRow: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm, gap: 4 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginBottom: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.90)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(22, 163, 74, 0.12)',
  },
  inputPill: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    maxHeight: 100,
  },
  input: { ...typography.body, color: colors.textPrimary, fontWeight: '500' },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
  },
  sendButtonDisabled: { backgroundColor: 'rgba(22, 163, 74, 0.18)', opacity: 0.6 },
});
