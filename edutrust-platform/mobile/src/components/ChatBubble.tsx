import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, shadows, spacing, typography } from '../theme';
import { ChatMessage } from '../types';

export const ChatBubble: React.FC<{ message: ChatMessage; agentName: string }> = ({
  message,
  agentName,
}) => {
  const isUser = message.role === 'user';
  return (
    <View style={[styles.row, isUser ? styles.rowRight : styles.rowLeft]}>
      {!isUser && (
        <View style={styles.agentRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>✨</Text>
          </View>
          <Text style={styles.agentLabel}>{agentName}</Text>
        </View>
      )}
      <View style={[styles.bubble, isUser ? styles.userBubble : styles.assistantBubble]}>
        <Text style={[styles.text, isUser && styles.userText]}>{message.content}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { marginBottom: spacing.md, maxWidth: '85%' },
  rowLeft: { alignSelf: 'flex-start' },
  rowRight: { alignSelf: 'flex-end' },
  agentRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6, marginLeft: 4 },
  avatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.borderAccent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  avatarText: { fontSize: 10 },
  agentLabel: { ...typography.tiny, color: colors.primaryDark, fontWeight: '800' },
  bubble: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  assistantBubble: {
    backgroundColor: colors.surface,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    ...shadows.card,
    borderBottomLeftRadius: 4,
  },
  userBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
    ...shadows.greenGlow,
  },
  text: { ...typography.body, color: colors.textPrimary, lineHeight: 21, fontWeight: '500' },
  userText: { color: '#FFFFFF', fontWeight: '600' },
});
