import React, { useState } from 'react';
import {
  Text,
  TouchableOpacity,
  View,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandMark, Button } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import { colors, gradients, spacing, typography, radius, shadows } from '../../theme';
import { AuthStackParamList } from '../../navigation/AuthNavigator';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

const SOCIAL = [
  { id: 'google', label: 'Google', icon: 'logo-google' as const },
  { id: 'apple', label: 'Apple', icon: 'logo-apple' as const },
  { id: 'linkedin', label: 'LinkedIn', icon: 'logo-linkedin' as const },
  { id: 'meta', label: 'Meta', icon: 'logo-facebook' as const },
];

export default function LoginScreen({ navigation }: Props) {
  const { requestOTP } = useAuth();
  const [phone, setPhone] = useState('');
  const [countryCode] = useState('+91');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const onContinue = async () => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      const res = await requestOTP({ phone: digits, countryCode });
      navigation.navigate('OTP', {
        phone: digits,
        countryCode,
        expiresInSeconds: res.expiresInSeconds,
      });
    } catch (e: any) {
      setError(getErrorMessage(e) || 'Unable to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={gradients.lightCanvas}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Top Navigation Bar with Back Button to Landing */}
            <View style={styles.topNav}>
              {navigation.canGoBack() ? (
                <TouchableOpacity
                  onPress={() => navigation.goBack()}
                  style={[styles.backBtn, shadows.card]}
                  accessibilityRole="button"
                  accessibilityLabel="Go back to landing page"
                >
                  <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
                </TouchableOpacity>
              ) : (
                <View style={{ width: 40 }} />
              )}
              <BrandMark compact />
              <View style={{ width: 40 }} />
            </View>

            {/* Header Badge */}
            <View style={styles.badge}>
              <Ionicons name="sparkles" size={13} color={colors.accentDeep} />
              <Text style={styles.badgeText}>SMARTER ADMISSIONS WITH EDU AI</Text>
            </View>

            <Text style={styles.headline}>Your journey abroad starts here</Text>
            <Text style={styles.sub}>
              Discover universities, build your profile and receive verified WhatsApp guidance from Edu.
            </Text>

            {/* Phone Input Card */}
            <View style={[styles.inputCard, shadows.card]}>
              <Text style={styles.inputCardLabel}>WhatsApp Phone Number</Text>
              <View style={styles.phoneRow}>
                <View style={styles.ccBox}>
                  <Text style={styles.flag}>🇮🇳</Text>
                  <Text style={styles.ccText}>{countryCode}</Text>
                </View>
                <TextInput
                  style={styles.phoneInput}
                  placeholder="Enter 10-digit number"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={(t) => {
                    setPhone(t);
                    if (error) setError(undefined);
                  }}
                  maxLength={15}
                  autoFocus
                />
              </View>
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={16} color={colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Button
              title="Continue with WhatsApp"
              onPress={onContinue}
              loading={loading}
              variant="accent"
              style={styles.cta}
            />

            <View style={styles.dividerRow}>
              <View style={styles.divider} />
              <Text style={styles.or}>or continue with</Text>
              <View style={styles.divider} />
            </View>

            <View style={styles.socialRow}>
              {SOCIAL.map((s) => (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.socialBtn, shadows.card]}
                  onPress={() => {
                    setError(
                      `${s.label} sign-in requires backend OAuth configuration. Use WhatsApp OTP for now.`
                    );
                  }}
                  accessibilityLabel={`Continue with ${s.label}`}
                >
                  <Ionicons name={s.icon} size={22} color={colors.primaryDark} />
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.note}>
              By continuing you agree to receive a secure one-time code on WhatsApp. No password needed.
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.accentLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderAccent,
  },
  badgeText: { ...typography.tiny, color: colors.accentDeep, fontWeight: '800' },
  headline: {
    ...typography.h1,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    fontWeight: '800',
  },
  sub: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
    lineHeight: 22,
  },
  inputCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  inputCardLabel: {
    ...typography.captionBold,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  phoneRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  ccBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  flag: { fontSize: 18 },
  ccText: { ...typography.bodyBold, color: colors.textPrimary, fontWeight: '700' },
  phoneInput: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.dangerSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
    fontWeight: '600',
    flex: 1,
  },
  cta: { marginTop: spacing.sm, marginBottom: spacing.lg },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.lg,
    gap: spacing.sm,
  },
  divider: { flex: 1, height: 1, backgroundColor: colors.border },
  or: { ...typography.caption, color: colors.textMuted, fontWeight: '600' },
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  socialBtn: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    ...typography.small,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 16,
  },
});

