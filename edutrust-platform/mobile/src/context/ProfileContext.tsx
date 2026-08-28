import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { profileApi } from '../api/endpoints/profile';
import { profileCompleteness } from '../ai/profileFields';
import { StudentProfile } from '../types';
import { useAuth } from './AuthContext';

interface ProfileContextValue {
  profile: Partial<StudentProfile>;
  completeness: number;
  isLoading: boolean;
  refresh: () => Promise<void>;
  updateProfile: (patch: Partial<StudentProfile>) => Promise<void>;
}

const ProfileContext = createContext<ProfileContextValue | undefined>(undefined);

export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [profile, setProfile] = useState<Partial<StudentProfile>>({});
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    try {
      const data = await profileApi.get();
      setProfile(data);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      // Seed the display name from the real, logged-in user — never a
      // placeholder — until the backend profile record loads.
      setProfile((prev) => ({ ...prev, fullName: prev.fullName ?? user?.name }));
      refresh();
    } else {
      setProfile({});
    }
  }, [isAuthenticated, user?.name, refresh]);

  const updateProfile = useCallback(async (patch: Partial<StudentProfile>) => {
    // Optimistic local merge so completeness updates immediately
    setProfile((prev) => ({ ...prev, ...patch }));
    try {
      const updated = await profileApi.update(patch);
      setProfile(updated);
    } catch {
      // keep optimistic values; user can refresh later
    }
  }, []);

  return (
    <ProfileContext.Provider
      value={{
        profile,
        completeness: profileCompleteness(profile),
        isLoading,
        refresh,
        updateProfile,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
};

export function useProfile(): ProfileContextValue {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used within ProfileProvider');
  return ctx;
}
