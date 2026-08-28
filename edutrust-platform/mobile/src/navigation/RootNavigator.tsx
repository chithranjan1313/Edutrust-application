import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { colors } from '../theme';

import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import OnboardingScreen from '../screens/Onboarding/OnboardingScreen';
import NewUserScreen from '../screens/Auth/NewUserScreen';

export type RootStackParamList = {
  CompleteName: undefined;
  Onboarding: undefined;
  Main: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function needsName(user: { name?: string } | null): boolean {
  if (!user?.name) return true;
  const n = user.name.trim().toLowerCase();
  return !n || n === 'student' || n === 'new user';
}

function Gate() {
  const { isAuthenticated, isLoading, user, pendingOTP } = useAuth();
  const { profile, completeness, isLoading: profileLoading } = useProfile();

  if (isLoading || (isAuthenticated && profileLoading && Object.keys(profile).length === 0)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.secondary} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <AuthNavigator />;
  }

  // New phone user with placeholder name → collect real name first
  if (needsName(user) || pendingOTP) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="CompleteName" component={NewUserScreen} />
      </Stack.Navigator>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName={completeness >= 100 ? 'Main' : 'Onboarding'}
    >
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="Main" component={MainNavigator} />
    </Stack.Navigator>
  );
}

export default function RootNavigator() {
  return (
    <NavigationContainer>
      <Gate />
    </NavigationContainer>
  );
}
