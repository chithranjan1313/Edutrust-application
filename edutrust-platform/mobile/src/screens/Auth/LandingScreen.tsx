import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, gradients, spacing, typography, radius, shadows } from '../../theme';
import { AuthStackParamList } from '../../navigation/AuthNavigator';

type Props = NativeStackScreenProps<AuthStackParamList, 'Landing'>;

const { width } = Dimensions.get('window');

const HIGHLIGHTS = [
  {
    icon: 'school-outline' as const,
    badgeColor: colors.primary,
    badgeBg: colors.primaryLight,
    title: 'Top Global Universities',
    desc: 'Targeted shortlisting for USA, UK, Canada, Australia & Europe.',
  },
  {
    icon: 'sparkles' as const,
    badgeColor: colors.accentDark,
    badgeBg: colors.accentLight,
    title: 'AI Smart Counselor',
    desc: 'Instant profile evaluation and SOP drafting powered by Edu AI.',
  },
  {
    icon: 'logo-whatsapp' as const,
    badgeColor: colors.primary,
    badgeBg: colors.primaryLight,
    title: 'Seamless WhatsApp Access',
    desc: 'Quick password-free login with instant WhatsApp OTP verification.',
  },
];

export default function LandingScreen({ navigation }: Props) {
  const onNext = () => {
    navigation.navigate('Login');
  };

  return (
    <View style={styles.root}>
      {/* Polymorphic ambient header backdrop */}
      <LinearGradient
        colors={['#F0FDF4', '#FEFCE8', '#F6FAF7']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.ambientTop}
      />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Header Brand Bar */}
          <View style={styles.header}>
            <Image
              source={require('../../../assets/edutrust-logo.png')}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="EduTrust Logo"
            />
            <View style={styles.topBadge}>
              <View style={styles.pulseDot} />
              <Text style={styles.topBadgeText}>AI ADMISSIONS 2026</Text>
            </View>
          </View>

          {/* Hero Tagline & Main Hook */}
          <View style={styles.heroSection}>
            <View style={styles.categoryPill}>
              <Ionicons name="sparkles" size={13} color={colors.accentDeep} />
              <Text style={styles.categoryPillText}>DISCOVER · PREPARE · FLY</Text>
            </View>

            {/* Exact Required Phrase */}
            <Text style={styles.taglineMain}>
              “let your dream{'\n'}
              <Text style={styles.taglineHighlight}>take wings”</Text>
            </Text>

            <Text style={styles.heroSub}>
              Your complete AI-powered study abroad companion. From dream university
              discovery to visa document prep and instant WhatsApp counseling.
            </Text>
          </View>

          {/* Stats Bar */}
          <View style={[styles.statsCard, shadows.card]}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>500+</Text>
              <Text style={styles.statLabel}>Universities</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>98.4%</Text>
              <Text style={styles.statLabel}>Visa Success</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>24/7</Text>
              <Text style={styles.statLabel}>AI Guidance</Text>
            </View>
          </View>

          {/* Feature Highlights */}
          <View style={styles.highlightsContainer}>
            {HIGHLIGHTS.map((item, idx) => (
              <View key={idx} style={[styles.highlightCard, shadows.card]}>
                <View style={[styles.iconWrap, { backgroundColor: item.badgeBg }]}>
                  <Ionicons name={item.icon} size={22} color={item.badgeColor} />
                </View>
                <View style={styles.highlightTextWrap}>
                  <Text style={styles.highlightTitle}>{item.title}</Text>
                  <Text style={styles.highlightDesc}>{item.desc}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Bottom Action Area */}
          <View style={styles.actionContainer}>
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={onNext}
              style={[styles.nextButtonContainer, shadows.floating]}
              accessibilityRole="button"
              accessibilityLabel="Next: Continue to login"
            >
              <LinearGradient
                colors={['#16A34A', '#22C55E']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.nextButtonGradient}
              >
                <View style={styles.btnTextRow}>
                  <Text style={styles.nextButtonText}>Get Started</Text>
                  <View style={styles.arrowCircle}>
                    <Ionicons name="arrow-forward" size={20} color={colors.primaryDark} />
                  </View>
                </View>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.securityRow}>
              <Ionicons name="shield-checkmark" size={15} color={colors.primary} />
              <Text style={styles.securityText}>Verified WhatsApp authentication · No password required</Text>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  ambientTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 380,
  },
  safe: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  logo: {
    width: 140,
    height: 44,
  },
  topBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderGreen,
    ...shadows.card,
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.secondary,
  },
  topBadgeText: {
    ...typography.tiny,
    color: colors.primaryDark,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  heroSection: {
    marginBottom: spacing.xl,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accentLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderAccent,
  },
  categoryPillText: {
    ...typography.tiny,
    color: colors.accentDeep,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  taglineMain: {
    fontSize: width < 380 ? 30 : 36,
    lineHeight: width < 380 ? 38 : 44,
    fontWeight: '900',
    color: colors.textPrimary,
    letterSpacing: -0.8,
    marginBottom: spacing.sm,
  },
  taglineHighlight: {
    color: colors.primary,
    fontWeight: '900',
  },
  heroSub: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    ...typography.h3,
    color: colors.primaryDark,
    fontWeight: '900',
  },
  statLabel: {
    ...typography.tiny,
    color: colors.textMuted,
    marginTop: 2,
    fontWeight: '600',
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.borderSubtle,
  },
  highlightsContainer: {
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  highlightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightTextWrap: {
    flex: 1,
  },
  highlightTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: 2,
    fontWeight: '700',
  },
  highlightDesc: {
    ...typography.small,
    color: colors.textMuted,
    lineHeight: 18,
  },
  actionContainer: {
    marginTop: spacing.sm,
  },
  nextButtonContainer: {
    borderRadius: radius.pill,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  nextButtonGradient: {
    paddingVertical: 16,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
  },
  btnTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  nextButtonText: {
    ...typography.h3,
    color: colors.textInverse,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  arrowCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  securityText: {
    ...typography.tiny,
    color: colors.textMuted,
    fontWeight: '500',
  },
});
