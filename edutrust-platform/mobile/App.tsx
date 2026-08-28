import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { ProfileProvider } from './src/context/ProfileContext';
import { ChatProvider } from './src/context/ChatContext';
import { NotificationProvider } from './src/context/NotificationContext';
import RootNavigator from './src/navigation/RootNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ProfileProvider>
          <NotificationProvider>
            <ChatProvider>
              <StatusBar style="dark" />
              <RootNavigator />
            </ChatProvider>
          </NotificationProvider>
        </ProfileProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
