import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GradientCard } from './GradientCard';
import { colors, gradients, spacing, typography } from '../theme';

export const CelebrationBanner: React.FC<{
  universityName: string;
  courseName?: string;
}> = ({ universityName, courseName }) => (
  <GradientCard colors={gradients.celebration} floating>
    <Text style={styles.emoji}>🎉</Text>
    <Text style={styles.title}>Congratulations!</Text>
    <Text style={styles.subtitle}>You've received an offer from</Text>
    <Text style={styles.uni}>{universityName}</Text>
    {courseName ? <Text style={styles.course}>{courseName}</Text> : null}
  </GradientCard>
);

const styles = StyleSheet.create({
  emoji: { fontSize: 32, marginBottom: spacing.xs },
  title: { ...typography.h1, color: colors.textInverse, marginBottom: 2 },
  subtitle: { ...typography.body, color: 'rgba(255,255,255,0.9)' },
  uni: { ...typography.h2, color: colors.textInverse, marginTop: spacing.xs },
  course: { ...typography.body, color: 'rgba(255,255,255,0.9)' },
});
