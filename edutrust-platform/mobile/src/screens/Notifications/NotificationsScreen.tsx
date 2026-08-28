import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ScreenContainer, Header, Card, EmptyState } from '../../components';
import { useNotifications } from '../../context/NotificationContext';
import { colors, spacing, typography } from '../../theme';

export default function NotificationsScreen() {
  const { notifications, markRead, refresh } = useNotifications();

  return (
    <ScreenContainer scroll={false}>
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.md }}>
        <Header title="Notifications" subtitle="Reminders and status updates land here." />
      </View>
      {notifications.length === 0 ? (
        <EmptyState icon="notifications-outline" title="You're all caught up" />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(n) => n.id}
          contentContainerStyle={{ padding: spacing.md }}
          onRefresh={refresh}
          refreshing={false}
          renderItem={({ item }) => (
            <TouchableOpacity onPress={() => !item.read && markRead(item.id)}>
              <Card style={[styles.card, !item.read && styles.unread]}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.body}>{item.body}</Text>
                <Text style={styles.date}>{new Date(item.createdAt).toLocaleString()}</Text>
              </Card>
            </TouchableOpacity>
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.sm },
  unread: { borderColor: colors.primary, borderWidth: 1.5 },
  title: { ...typography.bodyBold, color: colors.textPrimary },
  body: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  date: { ...typography.small, color: colors.textMuted, marginTop: spacing.xs },
});
