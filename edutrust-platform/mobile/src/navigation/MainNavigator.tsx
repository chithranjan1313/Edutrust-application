import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { colors, shadows, typography } from '../theme';

import DashboardScreen from '../screens/Dashboard/DashboardScreen';
import EduChatScreen from '../screens/Chat/EduChatScreen';
import UniversityRecommendationsScreen from '../screens/Universities/UniversityRecommendationsScreen';
import UniversityDetailScreen from '../screens/Universities/UniversityDetailScreen';
import ShortlistScreen from '../screens/Universities/ShortlistScreen';
import ApplicationTrackingScreen from '../screens/Applications/ApplicationTrackingScreen';
import MoreScreen from '../screens/More/MoreScreen';
import ProfileScreen from '../screens/Profile/ProfileScreen';
import EditProfileScreen from '../screens/Profile/EditProfileScreen';
import DocumentUploadScreen from '../screens/Documents/DocumentUploadScreen';
import SOPGeneratorScreen from '../screens/SOP/SOPGeneratorScreen';
import NotificationsScreen from '../screens/Notifications/NotificationsScreen';
import SettingsScreen from '../screens/Settings/SettingsScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function UniversitiesStack() {
  return (
    <Stack.Navigator screenOptions={{ headerTintColor: colors.primaryDark }}>
      <Stack.Screen
        name="Recommendations"
        component={UniversityRecommendationsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="UniversityDetail"
        component={UniversityDetailScreen}
        options={{ title: '', headerBackTitle: 'Back', headerShadowVisible: false }}
      />
      <Stack.Screen name="Shortlist" component={ShortlistScreen} options={{ title: 'My Shortlist' }} />
    </Stack.Navigator>
  );
}

function MoreStack() {
  return (
    <Stack.Navigator screenOptions={{ headerTintColor: colors.primaryDark }}>
      <Stack.Screen name="MoreHome" component={MoreScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: false }} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: 'Edit Profile' }} />
      <Stack.Screen name="Documents" component={DocumentUploadScreen} options={{ headerShown: false }} />
      <Stack.Screen name="SOP" component={SOPGeneratorScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}

function DashboardStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="DashboardHome" component={DashboardScreen} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}

const TAB_CONFIG: Record<string, { icon: keyof typeof Ionicons.glyphMap; iconActive: keyof typeof Ionicons.glyphMap; label: string }> = {
  Dashboard: { icon: 'home-outline', iconActive: 'home', label: 'Home' },
  Chat: { icon: 'sparkles-outline', iconActive: 'sparkles', label: 'Edu AI' },
  Universities: { icon: 'school-outline', iconActive: 'school', label: 'Universities' },
  Applications: { icon: 'paper-plane-outline', iconActive: 'paper-plane', label: 'Applications' },
  More: { icon: 'menu-outline', iconActive: 'menu', label: 'More' },
};

export default function MainNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabel: TAB_CONFIG[route.name].label,
        tabBarLabelStyle: { ...typography.small, fontWeight: '700', fontSize: 11 },
        tabBarStyle: [styles.tabBar, shadows.floating],
        tabBarIcon: ({ color, focused, size }) => (
          <View style={[styles.tabIconWrap, focused && styles.tabIconWrapActive]}>
            <Ionicons
              name={focused ? TAB_CONFIG[route.name].iconActive : TAB_CONFIG[route.name].icon}
              size={22}
              color={focused ? colors.primaryDark : colors.textMuted}
            />
          </View>
        ),
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardStack} />
      <Tab.Screen name="Chat" component={EduChatScreen} />
      <Tab.Screen name="Universities" component={UniversitiesStack} />
      <Tab.Screen name="Applications" component={ApplicationTrackingScreen} />
      <Tab.Screen name="More" component={MoreStack} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(22, 163, 74, 0.12)',
    height: Platform.OS === 'ios' ? 76 : 68,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 20 : 10,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  tabIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    borderRadius: 12,
  },
  tabIconWrapActive: {
    backgroundColor: colors.accentSoft,
  },
});
