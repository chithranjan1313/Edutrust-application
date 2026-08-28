import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { spacing } from '../theme';

/**
 * Official EduTrust logo — graduation cap with green motion trails
 * and EDU TRUST wordmark (yellow + green brand).
 */
export const BrandMark: React.FC<{ compact?: boolean; size?: 'sm' | 'md' | 'lg' }> = ({
  compact,
  size = 'md',
}) => {
  const height = size === 'sm' ? 36 : size === 'lg' ? 72 : 52;
  const width = height * 3.2; // logo is wide wordmark

  return (
    <View style={[styles.wrap, compact && { marginBottom: spacing.lg }]}>
      <Image
        source={require('../../assets/edutrust-logo.png')}
        style={{ width, height }}
        resizeMode="contain"
        accessibilityLabel="EduTrust"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.xl,
    alignItems: 'flex-start',
  },
});
