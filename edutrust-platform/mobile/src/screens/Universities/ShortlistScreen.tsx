import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { ScreenContainer, Header, Button, EmptyState, UniversityCard, FadeInView } from '../../components';
import { applicationsApi, universitiesApi } from '../../api/endpoints';
import { ShortlistEntry, University } from '../../types';
import { spacing } from '../../theme';

export default function ShortlistScreen({ navigation }: any) {
  const [entries, setEntries] = useState<(ShortlistEntry & { university?: University })[]>([]);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [shortlist, recs] = await Promise.all([
      universitiesApi.getShortlist(),
      universitiesApi.recommend(),
    ]);
    const byId = new Map(recs.map((u) => [u.id, u]));
    setEntries(shortlist.map((s) => ({ ...s, university: byId.get(s.universityId) })));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onApply = async (universityId: string) => {
    setSubmittingId(universityId);
    try {
      await applicationsApi.submit(universityId);
    } finally {
      setSubmittingId(null);
      load();
    }
  };

  const onRemove = async (universityId: string) => {
    await universitiesApi.removeFromShortlist(universityId);
    load();
  };

  return (
    <ScreenContainer>
      <Header title="My shortlist" subtitle="Universities you're planning to apply to." />
      {entries.length === 0 ? (
        <EmptyState
          icon="bookmark-outline"
          title="No dream universities yet"
          subtitle="Explore AI-matched universities and save your favorites here."
          ctaLabel="Explore Universities"
          onCta={() => navigation.navigate('Recommendations')}
        />
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(e) => e.universityId}
          scrollEnabled={false}
          renderItem={({ item, index }) =>
            item.university ? (
              <FadeInView delay={index * 40} style={{ marginBottom: spacing.md }}>
                <UniversityCard
                  university={item.university}
                  saved
                  onToggleSave={() => onRemove(item.universityId)}
                  onPress={() => navigation.navigate('UniversityDetail', { universityId: item.universityId })}
                />
                <View style={{ marginTop: spacing.sm }}>
                  <Button
                    title="Submit application"
                    onPress={() => onApply(item.universityId)}
                    loading={submittingId === item.universityId}
                  />
                </View>
              </FadeInView>
            ) : null
          }
        />
      )}
    </ScreenContainer>
  );
}
