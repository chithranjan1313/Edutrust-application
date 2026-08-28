import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GradientCard } from './GradientCard';
import { AnimatedPressable } from './AnimatedPressable';
import { colors, gradients, radius, spacing, typography } from '../theme';

interface AICardProps {
  title?: string;
  message: string;
  ctaLabel?: string;
  onPress: () => void;
}

// Edu AI surface — luminous yellow ↔ green polymorphic gradient card.
export const AICard: React.FC<AICardProps> = ({
  title = '✨ Edu AI Advisor',
  message,
  ctaLabel = 'Start chatting with Edu',
  onPress,
}) => {
  return (
    <AnimatedPressable onPress={onPress}>
      <GradientCard colors={gradients.ai} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} floating>
        <View style={styles.iconRow}>
          <View style={styles.sparkleBadge}>
            <Ionicons name="sparkles" size={15} color="#0F2E1B" />
          </View>
          <Text style={styles.title}>{title}</Text>
        </View>
        <Text style={styles.message}>{message}</Text>
        <View style={styles.ctaRow}>
          <View style={styles.ctaPill}>
            <Text style={styles.cta}>{ctaLabel}</Text>
            <Ionicons name="arrow-forward" size={15} color="#0F2E1B" />
          </View>
        </View>
      </GradientCard>
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  iconRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.xs + 2 },
  sparkleBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs + 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.70)',
  },
  title: { ...typography.h3, color: '#0F2E1B', fontWeight: '800' },
  message: {
    ...typography.body,
    color: '#143823',
    marginBottom: spacing.md,
    lineHeight: 21,
    fontWeight: '500',
  },
  ctaRow: { flexDirection: 'row', alignItems: 'center' },
  ctaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
  },
  cta: { ...typography.captionBold, color: '#0F2E1B', fontWeight: '700' },
});
