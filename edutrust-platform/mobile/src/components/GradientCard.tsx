import React from 'react';
import { StyleSheet, ViewProps } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius, shadows } from '../theme';

interface GradientCardProps extends ViewProps {
  colors: readonly [string, string, ...string[]];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  floating?: boolean;
}

export const GradientCard: React.FC<GradientCardProps> = ({
  colors: gradientColors,
  start = { x: 0, y: 0 },
  end = { x: 1, y: 1 },
  floating,
  style,
  children,
  ...rest
}) => {
  return (
    <LinearGradient
      colors={gradientColors}
      start={start}
      end={end}
      style={[
        styles.base,
        floating ? shadows.floating : shadows.card,
        style,
      ]}
      {...rest}
    >
      {children}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    padding: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.70)',
    overflow: 'hidden',
  },
});
