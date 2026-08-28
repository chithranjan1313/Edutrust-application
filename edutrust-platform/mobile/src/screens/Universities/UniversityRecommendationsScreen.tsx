import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ScreenContainer,
  SectionHeader,
  CountryCard,
  UniversityCard,
  UniversityCardSkeleton,
  EmptyState,
  FadeInView,
} from '../../components';
import { universitiesApi } from '../../api/endpoints';
import { University } from '../../types';
import { colors, radius, shadows, spacing, typography } from '../../theme';

const COUNTRY_FLAGS: Record<string, string> = {
  'United States': '🇺🇸',
  'United Kingdom': '🇬🇧',
  Canada: '🇨🇦',
  Australia: '🇦🇺',
  Germany: '🇩🇪',
  Ireland: '🇮🇪',
  'New Zealand': '🇳🇿',
  Singapore: '🇸🇬',
  France: '🇫🇷',
};

export default function UniversityRecommendationsScreen({ navigation }: any) {
  const [universities, setUniversities] = useState<University[]>([]);
  const [shortlistedIds, setShortlistedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [recs, shortlist] = await Promise.all([
        universitiesApi.recommend(),
        universitiesApi.getShortlist(),
      ]);
      setUniversities(recs);
      setShortlistedIds(new Set(shortlist.map((s) => s.universityId)));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleShortlist = async (uni: University) => {
    if (shortlistedIds.has(uni.id)) {
      await universitiesApi.removeFromShortlist(uni.id);
      setShortlistedIds((prev) => {
        const next = new Set(prev);
        next.delete(uni.id);
        return next;
      });
    } else {
      await universitiesApi.addToShortlist(uni.id);
      setShortlistedIds((prev) => new Set(prev).add(uni.id));
    }
  };

  const countries = useMemo(() => {
    const set = new Set(universities.map((u) => u.country));
    return Array.from(set);
  }, [universities]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return universities.filter((u) => {
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.country.toLowerCase().includes(q) ||
        u.courses.some((c) => c.toLowerCase().includes(q));
      const matchesCountry = !countryFilter || u.country === countryFilter;
      return matchesQuery && matchesCountry;
    });
  }, [universities, query, countryFilter]);

  const bestMatches = useMemo(
    () => [...filtered].sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0)).slice(0, 6),
    [filtered]
  );
  const topRanked = useMemo(() => [...filtered].sort((a, b) => a.ranking - b.ranking).slice(0, 6), [filtered]);
  const budgetFriendly = useMemo(
    () => [...filtered].sort((a, b) => a.tuitionPerYear - b.tuitionPerYear).slice(0, 6),
    [filtered]
  );

  const goToDetail = (uni: University) => navigation.navigate('UniversityDetail', { universityId: uni.id });

  return (
    <ScreenContainer scroll={false} style={{ padding: 0 }}>
      <View style={styles.header}>
        <Text style={styles.title}>Find your dream university</Text>
        <View style={[styles.searchBar, shadows.glass]}>
          <Ionicons name="search" size={18} color={colors.primaryDark} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search universities, courses or countries"
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={setQuery}
          />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <FadeInView>
          <SectionHeader title="Explore Countries" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.lg }}>
            <CountryCard
              flag="🌍"
              name="All"
              selected={countryFilter === null}
              onPress={() => setCountryFilter(null)}
            />
            {countries.map((c) => (
              <CountryCard
                key={c}
                flag={COUNTRY_FLAGS[c] ?? '🌍'}
                name={c}
                selected={countryFilter === c}
                onPress={() => setCountryFilter(countryFilter === c ? null : c)}
              />
            ))}
          </ScrollView>
        </FadeInView>

        {loading ? (
          <View style={{ gap: spacing.sm }}>
            <UniversityCardSkeleton />
            <UniversityCardSkeleton />
          </View>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title="No universities match your search"
            subtitle="Try a different keyword or clear the country filter."
          />
        ) : (
          <>
            <FadeInView delay={60}>
              <SectionHeader title="Best Matches For You" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                {bestMatches.map((u) => (
                  <UniversityCard
                    key={u.id}
                    university={u}
                    width={260}
                    saved={shortlistedIds.has(u.id)}
                    onToggleSave={() => toggleShortlist(u)}
                    onPress={() => goToDetail(u)}
                  />
                ))}
              </ScrollView>
            </FadeInView>

            <FadeInView delay={100}>
              <SectionHeader title="Top Ranked Universities" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                {topRanked.map((u) => (
                  <UniversityCard
                    key={u.id}
                    university={u}
                    width={260}
                    saved={shortlistedIds.has(u.id)}
                    onToggleSave={() => toggleShortlist(u)}
                    onPress={() => goToDetail(u)}
                  />
                ))}
              </ScrollView>
            </FadeInView>

            <FadeInView delay={140}>
              <SectionHeader title="Budget Friendly" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                {budgetFriendly.map((u) => (
                  <UniversityCard
                    key={u.id}
                    university={u}
                    width={260}
                    saved={shortlistedIds.has(u.id)}
                    onToggleSave={() => toggleShortlist(u)}
                    onPress={() => goToDetail(u)}
                  />
                ))}
              </ScrollView>
            </FadeInView>

            <View style={{ height: 80 }} />
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: 'transparent',
  },
  title: { ...typography.h1, color: colors.textPrimary, marginBottom: spacing.md, fontWeight: '800' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    backgroundColor: colors.surface,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  searchInput: { ...typography.body, color: colors.textPrimary, flex: 1, fontWeight: '500' },
  scrollContent: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  hScroll: { gap: spacing.sm + 2, paddingBottom: spacing.lg, paddingRight: spacing.md },
});
