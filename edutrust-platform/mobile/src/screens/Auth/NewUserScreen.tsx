import React, { useState } from 'react';
import {
  Text,
  View,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { BrandMark, Button } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { useProfile } from '../../context/ProfileContext';
import { colors, spacing, typography, radius } from '../../theme';

export default function NewUserScreen() {
  const { user, completeNewUser } = useAuth();
  const { updateProfile } = useProfile();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const onContinue = async () => {
    if (!firstName.trim()) {
      setError('Please enter your first name.');
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
      await completeNewUser(firstName.trim(), lastName.trim());
      try {
        await updateProfile({ fullName });
      } catch {
        // non-blocking
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.content}>
        <BrandMark compact />
        <Text style={styles.emoji}>👋</Text>
        <Text style={styles.title}>Welcome to EduTrust</Text>
        <Text style={styles.sub}>
          Your phone is verified. Tell us your name so Edu can personalize your journey.
        </Text>

        <Text style={styles.label}>First name</Text>
        <TextInput
          style={styles.input}
          placeholder="First name"
          placeholderTextColor={colors.textMuted}
          value={firstName}
          onChangeText={setFirstName}
          autoFocus
          autoCapitalize="words"
        />

        <Text style={styles.label}>Last name</Text>
        <TextInput
          style={styles.input}
          placeholder="Last name"
          placeholderTextColor={colors.textMuted}
          value={lastName}
          onChangeText={setLastName}
          autoCapitalize="words"
        />

        {user?.email?.includes('@phone.edutrust') ? (
          <Text style={styles.phoneNote}>Phone verified ✓</Text>
        ) : null}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button title="Continue" onPress={onContinue} loading={loading} style={styles.cta} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxl,
  },
  emoji: { fontSize: 36, marginBottom: spacing.sm },
  title: { ...typography.h1, color: colors.textPrimary, marginBottom: spacing.sm },
  sub: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
    lineHeight: 22,
  },
  label: {
    ...typography.captionBold,
    color: colors.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md - 2,
    ...typography.body,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  phoneNote: {
    ...typography.caption,
    color: colors.success,
    marginBottom: spacing.md,
  },
  error: { ...typography.caption, color: colors.danger, marginBottom: spacing.sm },
  cta: { marginTop: spacing.sm },
});
