import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View, TouchableOpacity, Dimensions, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ScreenContainer,
  CircularProgress,
  JourneyTracker,
  JourneyStep,
  AICard,
  NextStepCard,
  DeadlineCard,
  QuickActionGrid,
  QuickAction,
  SectionHeader,
  UniversityCard,
  FadeInView,
} from '../../components';
import { useAuth } from '../../context/AuthContext';
import { useProfile } from '../../context/ProfileContext';
import { useNotifications } from '../../context/NotificationContext';
import { applicationsApi, documentsApi, universitiesApi } from '../../api/endpoints';
import { Application, ShortlistEntry, StudentDocument, University } from '../../types';
import { colors, gradients, spacing, typography, radius, shadows } from '../../theme';
import { deriveDaysLeft } from '../../utils/presentation';

const SCREEN_W = Dimensions.get('window').width;
const COUNTRY_CARD_W = 136;
const SERVICE_CARD_W = Math.floor((SCREEN_W - spacing.md * 2 - 12) / 2);

export default function DashboardScreen({ navigation }: any) {
  const { user } = useAuth();
  const { profile, completeness } = useProfile();
  const { unreadCount, refresh: refreshNotifications } = useNotifications();
  const [documents, setDocuments] = useState<StudentDocument[]>([]);
  const [shortlist, setShortlist] = useState<ShortlistEntry[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [topMatches, setTopMatches] = useState<University[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadAll = useCallback(async () => {
    const [docs, sl, apps, recs] = await Promise.all([
      documentsApi.list(),
      universitiesApi.getShortlist(),
      applicationsApi.list(),
      universitiesApi.recommend(),
    ]);
    setDocuments(docs);
    setShortlist(sl);
    setApplications(apps);
    setTopMatches(recs.slice(0, 3));
    refreshNotifications();
  }, [refreshNotifications]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  };

  const firstName = (profile.fullName ?? user?.name ?? '').split(' ')[0] || 'there';
  const verifiedDocs = documents.filter((d) => d.status === 'Verified').length;
  const hasOffer = applications.some((a) => a.status === 'Offer Issued');
  const activeApp = applications.find((a) => a.status !== 'Rejected') ?? applications[0];

  const journeySteps: JourneyStep[] = [
    { key: 'profile', label: 'Profile', icon: 'person-outline', status: completeness >= 100 ? 'done' : 'active' },
    {
      key: 'documents',
      label: 'Documents',
      icon: 'document-text-outline',
      status: verifiedDocs > 0 ? 'done' : completeness >= 100 ? 'active' : 'upcoming',
    },
    {
      key: 'universities',
      label: 'Universities',
      icon: 'school-outline',
      status: shortlist.length > 0 ? 'done' : verifiedDocs > 0 ? 'active' : 'upcoming',
    },
    {
      key: 'applications',
      label: 'Applications',
      icon: 'paper-plane-outline',
      status: applications.length > 0 ? 'done' : shortlist.length > 0 ? 'active' : 'upcoming',
    },
    { key: 'offer', label: 'Offer', icon: 'trophy-outline', status: hasOffer ? 'done' : applications.length > 0 ? 'active' : 'upcoming' },
    { key: 'visa', label: 'Visa', icon: 'airplane-outline', status: 'upcoming' },
    { key: 'departure', label: 'Departure', icon: 'globe-outline', status: 'upcoming' },
  ];

  const nextStep = (() => {
    if (completeness < 100) {
      return {
        icon: 'chatbubble-ellipses-outline' as const,
        title: 'Finish your profile with Edu',
        description: `You're ${completeness}% done — a complete profile unlocks accurate university matches.`,
        progress: completeness,
        ctaLabel: 'Continue with Edu',
        onPress: () => navigation.getParent()?.navigate('Chat'),
      };
    }
    if (shortlist.length === 0) {
      return {
        icon: 'school-outline' as const,
        title: 'Build your shortlist',
        description: 'Your profile is ready — explore AI-matched universities and save your favorites.',
        ctaLabel: 'Explore universities',
        onPress: () => navigation.getParent()?.navigate('Universities'),
      };
    }
    if (documents.length === 0) {
      return {
        icon: 'document-text-outline' as const,
        title: 'Upload your documents',
        description: 'Passport, transcripts, and test scores — required before you can submit applications.',
        ctaLabel: 'Upload documents',
        onPress: () => navigation.getParent()?.navigate('More', { screen: 'Documents' }),
      };
    }
    if (applications.length === 0) {
      return {
        icon: 'paper-plane-outline' as const,
        title: 'Submit your first application',
        description: `You have ${shortlist.length} shortlisted universit${shortlist.length === 1 ? 'y' : 'ies'} ready to apply to.`,
        ctaLabel: 'Go to shortlist',
        onPress: () => navigation.getParent()?.navigate('Universities', { screen: 'Shortlist' }),
      };
    }
    return {
      icon: 'time-outline' as const,
      title: 'Track your applications',
      description: `${activeApp?.universityName ?? 'Your application'} is ${activeApp?.status.toLowerCase()}.`,
      ctaLabel: 'View applications',
      onPress: () => navigation.getParent()?.navigate('Applications'),
    };
  })();

  const quickActions: QuickAction[] = [
    {
      key: 'find',
      icon: 'search-outline',
      label: 'Find Universities',
      color: colors.primaryDark,
      onPress: () => navigation.getParent()?.navigate('Universities'),
    },
    {
      key: 'sop',
      icon: 'create-outline',
      label: 'Generate SOP',
      color: '#CA8A04',
      onPress: () => navigation.getParent()?.navigate('More', { screen: 'SOP' }),
    },
    {
      key: 'docs',
      icon: 'cloud-upload-outline',
      label: 'Upload Documents',
      color: colors.primary,
      onPress: () => navigation.getParent()?.navigate('More', { screen: 'Documents' }),
    },
    {
      key: 'eligibility',
      icon: 'checkmark-done-outline',
      label: 'Check Eligibility',
      color: '#EAB308',
      onPress: () => navigation.getParent()?.navigate('Chat'),
    },
  ];

  return (
    <ScreenContainer
      scroll
      style={{ paddingHorizontal: 0 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.welcomePill}>
            <Ionicons name="sparkles" size={12} color={colors.accentDeep} />
            <Text style={styles.welcomePillText}>EDUTRUST STUDY ABROAD</Text>
          </View>
          <Text style={styles.greeting}>Good {timeOfDayGreeting()}, {firstName} 👋</Text>
          <Text style={styles.subGreeting}>Let's build your journey abroad.</Text>
        </View>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => navigation.getParent()?.navigate('More', { screen: 'Profile' })}
        >
          <LinearGradient
            colors={gradients.ai}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.avatarWrap}
          >
            <Text style={styles.avatarText}>{(firstName[0] ?? 'S').toUpperCase()}</Text>
            {unreadCount > 0 && (
              <View style={styles.avatarBadge}>
                <Text style={styles.avatarBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <FadeInView>
          <SectionHeader title="Your Study Abroad Journey" />
          <View style={[styles.journeyCard, shadows.card]}>
            <JourneyTracker steps={journeySteps} />
          </View>
        </FadeInView>

        {completeness < 100 && (
          <FadeInView delay={40}>
            <View style={[styles.completeBanner, shadows.accentGlow]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.completeTitle}>Complete your EduTrust profile</Text>
                <Text style={styles.completeSub}>{completeness}% done · Unlock optimal AI matches</Text>
              </View>
              <TouchableOpacity
                style={styles.completeCta}
                onPress={() => navigation.getParent()?.navigate('Chat')}
                activeOpacity={0.85}
              >
                <Text style={styles.completeCtaText}>Continue</Text>
                <Ionicons name="arrow-forward" size={14} color="#0F2E1B" />
              </TouchableOpacity>
            </View>
          </FadeInView>
        )}

        <FadeInView delay={60}>
          <View style={[styles.progressCard, shadows.card]}>
            <CircularProgress percent={completeness} label="Profile completed" />
            <View style={styles.statsCol}>
              <StatRow icon="document-text-outline" label="Documents verified" value={`${verifiedDocs}/${documents.length || 0}`} />
              <StatRow icon="school-outline" label="Shortlisted universities" value={String(shortlist.length)} />
              <StatRow icon="paper-plane-outline" label="Active applications" value={String(applications.filter((a) => a.status !== 'Rejected').length)} />
            </View>
          </View>
        </FadeInView>

        <FadeInView delay={120}>
          <NextStepCard {...nextStep} />
        </FadeInView>

        <FadeInView delay={160}>
          <AICard
            message="Not sure which university is right for you? Edu AI can shortlist your best-fit options in minutes."
            onPress={() => navigation.getParent()?.navigate('Chat')}
          />
        </FadeInView>

        {activeApp && activeApp.status !== 'Rejected' && activeApp.status !== 'Offer Issued' && (
          <FadeInView delay={200}>
            <DeadlineCard
              universityName={activeApp.universityName}
              daysLeft={deriveDaysLeft(activeApp.id)}
            />
          </FadeInView>
        )}

        <FadeInView delay={240}>
          <SectionHeader title="Quick Actions" />
          <QuickActionGrid actions={quickActions} />
        </FadeInView>

        {topMatches.length > 0 && (
          <FadeInView delay={280}>
            <SectionHeader
              title="Universities for You"
              actionLabel="See all"
              onAction={() => navigation.getParent()?.navigate('Universities')}
            />
            <View style={{ gap: spacing.sm + 2 }}>
              {topMatches.map((u) => (
                <UniversityCard
                  key={u.id}
                  university={u}
                  saved={shortlist.some((s) => s.universityId === u.id)}
                  onPress={() => navigation.getParent()?.navigate('Universities')}
                />
              ))}
            </View>
          </FadeInView>
        )}

        <FadeInView delay={320}>
          <SectionHeader
            title="Explore Countries"
            actionLabel="Explore all"
            onAction={() => navigation.getParent()?.navigate('Universities')}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            nestedScrollEnabled
            decelerationRate="fast"
            snapToInterval={COUNTRY_CARD_W + 14}
            snapToAlignment="start"
            style={{ marginHorizontal: -spacing.md }}
            contentContainerStyle={{
              paddingHorizontal: spacing.md,
              paddingVertical: 8,
              flexDirection: 'row',
              alignItems: 'stretch',
            }}
          >
            {[
              { flag: '🇺🇸', name: 'United States', short: 'USA', tag: 'STEM & MBA', unis: '120+', colors: ['#FEF08A', '#BBF7D0'] },
              { flag: '🇬🇧', name: 'United Kingdom', short: 'UK', tag: '1-year masters', unis: '90+', colors: ['#BBF7D0', '#86EFAC'] },
              { flag: '🇨🇦', name: 'Canada', short: 'Canada', tag: 'PR pathways', unis: '80+', colors: ['#FEF9C3', '#DCFCE7'] },
              { flag: '🇦🇺', name: 'Australia', short: 'Australia', tag: 'Post-study work', unis: '70+', colors: ['#BBF7D0', '#FEF08A'] },
              { flag: '🇩🇪', name: 'Germany', short: 'Germany', tag: 'Low tuition', unis: '60+', colors: ['#DCFCE7', '#BBF7D0'] },
              { flag: '🇮🇪', name: 'Ireland', short: 'Ireland', tag: 'Tech hub', unis: '40+', colors: ['#FEF08A', '#86EFAC'] },
            ].map((c) => (
              <TouchableOpacity
                key={c.short}
                activeOpacity={0.9}
                onPress={() => navigation.getParent()?.navigate('Universities')}
                style={styles.countryCard}
              >
                <LinearGradient
                  colors={c.colors as any}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.countryFlagBanner}
                >
                  <Text style={{ fontSize: 40 }}>{c.flag}</Text>
                </LinearGradient>
                <View style={{ padding: 12 }}>
                  <Text style={styles.countryName} numberOfLines={1}>
                    {c.short}
                  </Text>
                  <Text style={styles.countryTag} numberOfLines={1}>
                    {c.tag}
                  </Text>
                  <View style={styles.countryFooter}>
                    <View style={styles.countryUniPill}>
                      <Text style={styles.countryUniPillText}>{c.unis} unis</Text>
                    </View>
                    <Ionicons name="arrow-forward-circle" size={18} color={colors.primaryDark} />
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </FadeInView>

        <FadeInView delay={360}>
          <SectionHeader title="Quick Services" />
          <View style={styles.servicesGrid}>
            {[
              { icon: 'school-outline' as const, label: 'Find Universities', desc: 'AI-matched options', nav: () => navigation.getParent()?.navigate('Universities'), bg: colors.primaryLight, iconColor: colors.primaryDark },
              { icon: 'sparkles-outline' as const, label: 'Ask Edu', desc: 'Instant guidance', nav: () => navigation.getParent()?.navigate('Chat'), bg: colors.accentSoft, iconColor: '#CA8A04' },
              { icon: 'document-text-outline' as const, label: 'SOP Generator', desc: 'Personalized SOP', nav: () => navigation.getParent()?.navigate('More', { screen: 'SOP' }), bg: colors.accentSoft, iconColor: '#CA8A04' },
              { icon: 'cloud-upload-outline' as const, label: 'Documents', desc: 'Upload & verify', nav: () => navigation.getParent()?.navigate('More', { screen: 'Documents' }), bg: colors.primaryLight, iconColor: colors.primaryDark },
              { icon: 'paper-plane-outline' as const, label: 'Applications', desc: 'Track status', nav: () => navigation.getParent()?.navigate('Applications'), bg: colors.primaryLight, iconColor: colors.primaryDark },
              { icon: 'cash-outline' as const, label: 'Scholarships', desc: 'Funding options', nav: () => navigation.getParent()?.navigate('Chat'), bg: colors.accentSoft, iconColor: '#CA8A04' },
              { icon: 'business-outline' as const, label: 'Education Loans', desc: 'Finance your study', nav: () => navigation.getParent()?.navigate('Chat'), bg: colors.accentSoft, iconColor: '#CA8A04' },
              { icon: 'airplane-outline' as const, label: 'Visa Guidance', desc: 'Step-by-step help', nav: () => navigation.getParent()?.navigate('Chat'), bg: colors.primaryLight, iconColor: colors.primaryDark },
            ].map((s) => (
              <TouchableOpacity
                key={s.label}
                activeOpacity={0.88}
                onPress={s.nav}
                style={[styles.serviceCard, shadows.card]}
              >
                <View style={[styles.serviceIconWrap, { backgroundColor: s.bg }]}>
                  <Ionicons name={s.icon} size={20} color={s.iconColor} />
                </View>
                <Text style={styles.serviceLabel}>
                  {s.label}
                </Text>
                <Text style={styles.serviceDesc}>{s.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </FadeInView>
      </View>
    </ScreenContainer>
  );
}

function timeOfDayGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

function StatRow({ icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <View style={styles.statRow}>
      <View style={styles.statIconWrap}>
        <Ionicons name={icon} size={14} color={colors.primaryDark} />
      </View>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  welcomePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
    marginBottom: 6,
    borderWidth: 1,
    borderColor: colors.borderAccent,
  },
  welcomePillText: {
    ...typography.tiny,
    color: colors.accentDeep,
    fontWeight: '800',
  },
  greeting: { ...typography.h1, color: colors.textPrimary, fontWeight: '800' },
  subGreeting: { ...typography.body, color: colors.textSecondary, marginTop: 2 },
  avatarWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    ...shadows.accentGlow,
  },
  avatarText: { ...typography.h3, color: '#0F2E1B', fontWeight: '800' },
  avatarBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: colors.danger,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  avatarBadgeText: { ...typography.micro, color: colors.textInverse },
  content: { paddingHorizontal: spacing.md, gap: spacing.lg },
  journeyCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: spacing.sm,
  },
  progressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    padding: spacing.md,
    gap: spacing.md,
  },
  statsCol: { flex: 1, gap: spacing.sm },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: { ...typography.caption, color: colors.textSecondary, flex: 1 },
  statValue: { ...typography.bodyBold, color: colors.textPrimary, fontWeight: '700' },
  completeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF9C3',
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: 'rgba(250, 204, 21, 0.50)',
    padding: spacing.md,
    gap: spacing.sm,
  },
  completeTitle: { ...typography.bodyBold, color: '#0F2E1B', fontWeight: '800' },
  completeSub: { ...typography.caption, color: '#4B5563', marginTop: 2 },
  completeCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.accentDark,
    ...shadows.accentGlow,
  },
  completeCtaText: { ...typography.captionBold, color: '#0F2E1B', fontWeight: '800' },
  countryCard: {
    width: COUNTRY_CARD_W + 16,
    marginRight: 14,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    ...shadows.card,
  },
  countryFlagBanner: {
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countryName: { fontSize: 15, fontWeight: '800', color: colors.textPrimary },
  countryTag: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  countryFooter: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countryUniPill: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.borderGreen,
  },
  countryUniPillText: { fontSize: 10, fontWeight: '700', color: colors.primaryDark },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: spacing.xl,
  },
  serviceCard: {
    width: SERVICE_CARD_W,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    padding: 14,
    minHeight: 110,
  },
  serviceIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
  },
  serviceLabel: { fontSize: 13, fontWeight: '700', color: colors.textPrimary, marginBottom: 2 },
  serviceDesc: { fontSize: 11, color: colors.textMuted, lineHeight: 15 },
});
