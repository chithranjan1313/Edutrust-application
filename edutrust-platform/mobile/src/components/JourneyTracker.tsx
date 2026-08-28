import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '../theme';

export interface JourneyStep {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  status: 'done' | 'active' | 'upcoming';
}

// Horizontal scrollable journey tracker — with vibrant yellow for active and emerald green for completed.
export const JourneyTracker: React.FC<{ steps: JourneyStep[] }> = ({ steps }) => {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {steps.map((step, idx) => {
        const isLast = idx === steps.length - 1;
        const isDone = step.status === 'done';
        const isActive = step.status === 'active';

        const dotBg = isDone
          ? colors.primary
          : isActive
            ? colors.accent
            : 'rgba(255, 255, 255, 0.7)';

        const dotBorder = isDone
          ? colors.primary
          : isActive
            ? colors.accentDark
            : 'rgba(22, 163, 74, 0.18)';

        const iconColor = isDone
          ? colors.textInverse
          : isActive
            ? colors.textOnYellow
            : colors.textMuted;

        const lineColor = isDone ? colors.primary : 'rgba(22, 163, 74, 0.14)';

        return (
          <View key={step.key} style={styles.stepWrap}>
            <View style={styles.stepColumn}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: dotBg, borderColor: dotBorder },
                  isActive && [styles.dotActive, shadows.accentGlow],
                  isDone && shadows.greenGlow,
                ]}
              >
                {isDone ? (
                  <Ionicons name="checkmark" size={14} color={iconColor} />
                ) : (
                  <Ionicons name={step.icon} size={14} color={iconColor} />
                )}
              </View>
              <Text
                style={[
                  typography.small,
                  {
                    color: isActive
                      ? colors.textPrimary
                      : isDone
                        ? colors.primaryDark
                        : colors.textMuted,
                    marginTop: spacing.xs + 2,
                    fontWeight: isActive ? '800' : isDone ? '700' : '500',
                  },
                ]}
              >
                {step.label}
              </Text>
            </View>
            {!isLast && <View style={[styles.line, { backgroundColor: lineColor }]} />}
          </View>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: { alignItems: 'flex-start', paddingVertical: spacing.md - 2, paddingRight: spacing.lg },
  stepWrap: { flexDirection: 'row', alignItems: 'flex-start' },
  stepColumn: { alignItems: 'center', width: 72 },
  dot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotActive: {
    transform: [{ scale: 1.1 }],
  },
  line: { height: 2.5, width: 28, marginTop: 15, marginHorizontal: -4, borderRadius: 2 },
});
