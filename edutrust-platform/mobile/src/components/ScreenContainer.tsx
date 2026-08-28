import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ScrollViewProps,
  StyleSheet,
  View,
  ViewProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, spacing } from '../theme';

interface ScreenContainerProps extends ViewProps {
  scroll?: boolean;
  keyboardAvoiding?: boolean;
  refreshControl?: ScrollViewProps['refreshControl'];
}

export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  style,
  scroll = true,
  keyboardAvoiding = false,
  refreshControl,
  ...rest
}) => {
  const content = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.scrollContent, style]}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, style]} {...rest}>
      {children}
    </View>
  );

  return (
    <LinearGradient
      colors={gradients.lightCanvas}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        {keyboardAvoiding ? (
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            {content}
          </KeyboardAvoidingView>
        ) : (
          content
        )}
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1, backgroundColor: 'transparent' },
  scrollContent: { padding: spacing.md, flexGrow: 1 },
  content: { flex: 1, padding: spacing.md },
});
