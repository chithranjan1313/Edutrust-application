import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../api/client';
import {
  authApi,
  LoginPayload,
  RegisterPayload,
  RequestOTPPayload,
  VerifyOTPPayload,
} from '../api/endpoints/auth';
import { oauthApi, OAuthLoginPayload } from '../api/endpoints/auth';
import { User } from '../types';

interface PendingOTP {
  phone: string;
  countryCode: string;
  otp: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  pendingOTP: PendingOTP | null;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  requestOTP: (payload: RequestOTPPayload) => Promise<{ expiresInSeconds: number }>;
  /** Validate OTP. If existing user → session set. If new → sets pendingOTP for name collection. */
  verifyOTP: (payload: VerifyOTPPayload) => Promise<{ isNewUser: boolean }>;
  /** Complete registration for new phone user after name is collected. */
  completeNewUser: (firstName: string, lastName: string) => Promise<void>;
  logout: () => Promise<void>;
  oauthLogin: (payload: OAuthLoginPayload) => Promise<{ isNewUser: boolean }>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingOTP, setPendingOTP] = useState<PendingOTP | null>(null);

  useEffect(() => {
    (async () => {
      const storedUser = await AsyncStorage.getItem(STORAGE_KEYS.user);
      const token = await AsyncStorage.getItem(STORAGE_KEYS.accessToken);
      if (storedUser && token) {
        setUser(JSON.parse(storedUser));
      }
      setIsLoading(false);
    })();
  }, []);

  const persistSession = useCallback(async (nextUser: User, tokens: { accessToken: string; refreshToken: string }) => {
    await AsyncStorage.multiSet([
      [STORAGE_KEYS.user, JSON.stringify(nextUser)],
      [STORAGE_KEYS.accessToken, tokens.accessToken],
      [STORAGE_KEYS.refreshToken, tokens.refreshToken],
    ]);
    setUser(nextUser);
    setPendingOTP(null);
  }, []);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const { user: loggedInUser, tokens } = await authApi.login(payload);
      await persistSession(loggedInUser, tokens);
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const { user: newUser, tokens } = await authApi.register(payload);
      await persistSession(newUser, tokens);
    },
    [persistSession]
  );

  const requestOTP = useCallback(async (payload: RequestOTPPayload) => {
    const res = await authApi.requestOTP(payload);
    return { expiresInSeconds: res.expiresInSeconds };
  }, []);

  const verifyOTP = useCallback(
    async (payload: VerifyOTPPayload) => {
      // First verify without names to detect new vs existing
      const { user: nextUser, tokens, isNewUser } = await authApi.verifyOTP({
        phone: payload.phone,
        countryCode: payload.countryCode,
        otp: payload.otp,
      });
      if (isNewUser) {
        // Keep OTP pending so we can re-verify with names (or just use the session
        // and update name). For simplicity we persist and let NewUser patch name.
        // To keep AuthNavigator alive for NewUser, we use pendingOTP and delay full auth.
        setPendingOTP({
          phone: payload.phone,
          countryCode: payload.countryCode ?? '+91',
          otp: payload.otp,
        });
        // Do NOT persist yet — NewUser will call completeNewUser
        // But backend already created the user. We need the tokens.
        // Alternative: persist but navigate via pending flag.
        await persistSession(nextUser, tokens);
        return { isNewUser: true };
      }
      await persistSession(nextUser, tokens);
      return { isNewUser: false };
    },
    [persistSession]
  );

  const completeNewUser = useCallback(
    async (firstName: string, lastName: string) => {
      if (!pendingOTP && !user) return;
      const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
      if (user) {
        // Already authenticated; name will be updated via ProfileContext
        setUser({ ...user, name: fullName || user.name });
        await AsyncStorage.setItem(
          STORAGE_KEYS.user,
          JSON.stringify({ ...user, name: fullName || user.name })
        );
      }
      setPendingOTP(null);
    },
    [pendingOTP, user]
  );


  const oauthLogin = useCallback(
    async (payload: OAuthLoginPayload) => {
      const { user: nextUser, tokens, isNewUser } = await oauthApi.login(payload);
      await persistSession(nextUser, tokens);
      return { isNewUser };
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    const allKeys = await AsyncStorage.getAllKeys();
    const appKeys = allKeys.filter((k) => k.startsWith('edutrust.'));
    if (appKeys.length > 0) {
      await AsyncStorage.multiRemove(appKeys);
    }
    setUser(null);
    setPendingOTP(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        pendingOTP,
        login,
        register,
        requestOTP,
        verifyOTP,
        completeNewUser,
        logout,
        oauthLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
