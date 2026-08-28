import React, { useEffect, useRef, useState } from 'react';
import {
  Text,
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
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

type Props = NativeStackScreenProps<AuthStackParamList, 'OTP'>;

const OTP_LENGTH = 6;

export default function OTPScreen({ navigation, route }: Props) {
  const { phone, countryCode, expiresInSeconds } = route.params;
  const { requestOTP, verifyOTP } = useAuth();
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [timer, setTimer] = useState(expiresInSeconds || 60);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [attemptsLeft, setAttemptsLeft] = useState(3);
  const [locked, setLocked] = useState(false);
  const inputs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    if (timer <= 0) return;
    const id = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(id);
  }, [timer]);

  const code = digits.join('');

  const onChangeDigit = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    setError(undefined);
    if (clean && index < OTP_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
    if (clean && index === OTP_LENGTH - 1 && next.every((d) => d)) {
      // auto-submit when complete
      setTimeout(() => submit(next.join('')), 50);
    }
  };

  const onKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const submit = async (otpValue?: string) => {
    const otp = otpValue ?? code;
    if (otp.length < OTP_LENGTH) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }
    if (locked) return;
    setLoading(true);
    setError(undefined);
    try {
      await verifyOTP({ phone, countryCode, otp });
    } catch (e: any) {
      const msg = getErrorMessage(e) || "That code doesn't look right.";
      if (msg.toLowerCase().includes('too many') || msg.toLowerCase().includes('429')) {
        setLocked(true);
        setError('Too many incorrect attempts.\nRequest a new OTP to continue.');
        setAttemptsLeft(0);
      } else if (msg.toLowerCase().includes('expired')) {
        setError('Your verification code has expired.');
        setTimer(0);
      } else {
        const left = Math.max(0, attemptsLeft - 1);
        setAttemptsLeft(left);
        setError(
          left > 0
            ? `That code doesn't look right.\nPlease check the code sent to your WhatsApp.\n${left} attempt${left === 1 ? '' : 's'} remaining`
            : 'Too many incorrect attempts.\nRequest a new OTP to continue.'
        );
        if (left <= 0) setLocked(true);
        setDigits(Array(OTP_LENGTH).fill(''));
        inputs.current[0]?.focus();
      }
    } finally {
      setLoading(false);
    }
  };

  const onResend = async () => {
    if (timer > 0) return;
    setLoading(true);
    setError(undefined);
    setLocked(false);
    setAttemptsLeft(3);
    setDigits(Array(OTP_LENGTH).fill(''));
    try {
      const res = await requestOTP({ phone, countryCode });
      setTimer(res.expiresInSeconds || 60);
      inputs.current[0]?.focus();
    } catch (e: any) {
      setError(getErrorMessage(e) || 'Could not resend OTP.');
    } finally {
      setLoading(false);
    }
  };

  const masked = `${countryCode} ${phone.slice(0, 2)}••••${phone.slice(-2)}`;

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
          <View style={styles.content}>
            <View style={styles.topNav}>
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={[styles.backBtn, shadows.card]}
                accessibilityRole="button"
                accessibilityLabel="Change phone number"
              >
                <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
              <BrandMark compact />
              <View style={{ width: 38 }} />
            </View>

            <View style={styles.badge}>
              <Ionicons name="logo-whatsapp" size={13} color={colors.primaryDark} />
              <Text style={styles.badgeText}>WHATSAPP VERIFICATION</Text>
            </View>

            <Text style={styles.title}>Verify your number</Text>
            <Text style={styles.sub}>
              Enter the 6-digit code sent to your WhatsApp{'\n'}
              <Text style={styles.phoneHighlight}>{masked}</Text>
            </Text>



            <View style={styles.otpRow}>
              {digits.map((d, i) => (
                <TextInput
                  key={i}
                  ref={(r) => {
                    inputs.current[i] = r;
                  }}
                  style={[
                    styles.otpBox,
                    shadows.card,
                    d ? styles.otpFilled : null,
                    error ? styles.otpError : null,
                  ]}
                  value={d}
                  onChangeText={(v) => onChangeDigit(i, v)}
                  onKeyPress={({ nativeEvent }) => onKeyPress(i, nativeEvent.key)}
                  keyboardType="number-pad"
                  maxLength={1}
                  selectTextOnFocus
                  editable={!locked}
                />
              ))}
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={16} color={colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {!locked ? (
              <Button
                title="Verify & Continue"
                onPress={() => submit()}
                loading={loading}
                variant="accent"
                style={styles.cta}
              />
            ) : (
              <Button
                title="Request New OTP"
                onPress={onResend}
                loading={loading}
                variant="primary"
                style={styles.cta}
              />
            )}

            <View style={styles.resendRow}>
              {timer > 0 ? (
                <Text style={styles.timer}>
                  Resend code in 00:{timer.toString().padStart(2, '0')}
                </Text>
              ) : (
                <TouchableOpacity onPress={onResend} disabled={loading} style={styles.resendBtn}>
                  <Ionicons name="refresh" size={14} color={colors.primaryDark} style={{ marginRight: 4 }} />
                  <Text style={styles.resendLink}>Resend code via WhatsApp</Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
              <Text style={styles.backText}>Edit phone number</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1 },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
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
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderGreen,
  },
  badgeText: { ...typography.tiny, color: colors.primaryDark, fontWeight: '800' },
  title: { ...typography.h1, color: colors.textPrimary, marginBottom: spacing.xs, fontWeight: '800' },
  sub: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
    lineHeight: 22,
  },
  phoneHighlight: { ...typography.bodyBold, color: colors.primaryDark, fontWeight: '700' },
  devOtpBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.accentLight,
    borderWidth: 1,
    borderColor: colors.borderAccent,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
  },
  devOtpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  devOtpText: {
    ...typography.captionBold,
    color: colors.textPrimary,
  },
  devOtpCode: {
    ...typography.bodyBold,
    color: colors.accentDeep,
    letterSpacing: 2,
  },
  devFillPill: {
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderAccent,
  },
  devFillText: {
    ...typography.tiny,
    color: colors.accentDeep,
    fontWeight: '800',
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: spacing.md,
  },
  otpBox: {
    flex: 1,
    height: 56,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  otpFilled: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  otpError: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerSoft,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.dangerSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
    fontWeight: '600',
    flex: 1,
  },
  cta: { marginTop: spacing.sm },
  resendRow: { alignItems: 'center', marginTop: spacing.lg },
  timer: { ...typography.body, color: colors.textMuted, fontWeight: '500' },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.borderGreen,
  },
  resendLink: { ...typography.bodyBold, color: colors.primaryDark, fontWeight: '700' },
  back: { alignItems: 'center', marginTop: spacing.xl },
  backText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
});

