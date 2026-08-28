import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer, Header, Card } from '../../components';
import { useNotifications } from '../../context/NotificationContext';
import { colors, spacing, typography } from '../../theme';

const ITEMS: { icon: any; label: string; route: string; badgeKey?: 'unread' }[] = [
  { icon: 'person-outline', label: 'Profile', route: 'Profile' },
  { icon: 'document-text-outline', label: 'Documents', route: 'Documents' },
  { icon: 'create-outline', label: 'SOP Generator', route: 'SOP' },
  { icon: 'notifications-outline', label: 'Notifications', route: 'Notifications', badgeKey: 'unread' },
  { icon: 'settings-outline', label: 'Settings', route: 'Settings' },
];

export default function MoreScreen({ navigation }: any) {
  const { unreadCount } = useNotifications();

  return (
    <ScreenContainer>
      <Header title="More" />
      <Card style={{ padding: 0 }}>
        {ITEMS.map((item, idx) => (
          <TouchableOpacity
            key={item.route}
            style={[styles.row, idx < ITEMS.length - 1 && styles.divider]}
            onPress={() => navigation.navigate(item.route)}
          >
            <Ionicons name={item.icon} size={20} color={colors.secondary} />
            <Text style={styles.label}>{item.label}</Text>
            {item.badgeKey === 'unread' && unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount}</Text>
              </View>
            )}
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ))}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.sm },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  label: { ...typography.body, color: colors.textPrimary, flex: 1 },
  badge: { backgroundColor: colors.danger, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 1, marginRight: spacing.xs },
  badgeText: { ...typography.small, color: colors.textInverse, fontWeight: '700' },
});
