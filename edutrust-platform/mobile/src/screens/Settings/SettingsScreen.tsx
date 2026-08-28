import React from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer, Header, Card, Button } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { colors, spacing, typography } from '../../theme';

export default function SettingsScreen({ navigation }: any) {
  const { user, logout } = useAuth();
  const { resetConversation } = useChat();

  const onLogout = () => {
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: logout },
    ]);
  };

  const onResetChat = () => {
    Alert.alert('Reset conversation', "This clears your chat history with Edu (your saved profile is kept).", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: resetConversation },
    ]);
  };

  return (
    <ScreenContainer>
      <Header title="Settings" />

      <Card style={{ marginBottom: spacing.md }}>
        <View style={styles.accountRow}>
          <Ionicons name="person-circle-outline" size={40} color={colors.secondary} />
          <View style={{ marginLeft: spacing.sm }}>
            <Text style={styles.name}>{user?.name}</Text>
            <Text style={styles.email}>{user?.email}</Text>
          </View>
        </View>
        <Button
          title="Edit profile"
          variant="outline"
          onPress={() => navigation.navigate('Profile')}
          style={{ marginTop: spacing.md }}
        />
      </Card>

      <Card style={{ marginBottom: spacing.md }}>
        <Text style={styles.sectionTitle}>Edu (AI Counselor)</Text>
        <Button title="Reset conversation" variant="outline" onPress={onResetChat} />
      </Card>

      <Card style={{ marginBottom: spacing.md }}>
        <Text style={styles.sectionTitle}>Danger zone</Text>
        <Button title="Log out" variant="danger" onPress={onLogout} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  accountRow: { flexDirection: 'row', alignItems: 'center' },
  name: { ...typography.bodyBold, color: colors.textPrimary },
  email: { ...typography.caption, color: colors.textSecondary },
  sectionTitle: { ...typography.bodyBold, color: colors.textPrimary, marginBottom: spacing.sm },
});
