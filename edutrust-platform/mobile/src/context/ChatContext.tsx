import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { openingGreeting, runTurn } from '../ai/EduAgent';
import { AGENT_NAME } from '../ai';
import { profileCompleteness } from '../ai/profileFields';
import { storage } from '../services/storage';
import { ChatMessage, StudentProfile } from '../types';
import { useAuth } from './AuthContext';
import { useProfile } from './ProfileContext';

interface ChatContextValue {
  agentName: string;
  messages: ChatMessage[];
  isSending: boolean;
  escalated: boolean;
  completeness: number;
  sendMessage: (text: string) => Promise<void>;
  resetConversation: () => void;
}

const ChatContext = createContext<ChatContextValue | undefined>(undefined);

function chatStorageKey(userId?: string) {
  return `edutrust.chat.${userId ?? 'anonymous'}`;
}

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { profile, updateProfile } = useProfile();
  const [messages, setMessages] = useState<ChatMessage[]>([openingGreeting()]);
  const [isSending, setIsSending] = useState(false);
  const [escalated, setEscalated] = useState(false);
  // Optimistic, chat-local view of the profile. Edu's next question always
  // depends on this, NOT on whether the backend PATCH /profile call has
  // succeeded yet — a slow or failed sync must never make the conversation
  // look stuck or repeat a question the student already answered.
  const [localOverrides, setLocalOverrides] = useState<Partial<StudentProfile>>({});

  const effectiveProfile = { ...profile, ...localOverrides };

  useEffect(() => {
    (async () => {
      if (!user) return;
      const saved = await storage.getJSON<ChatMessage[]>(chatStorageKey(user.id));
      if (saved && saved.length > 0) setMessages(saved);
    })();
  }, [user]);

  // Once the authoritative profile catches up from the backend, drop any
  // overrides it now agrees with, so we don't hold stale local state forever.
  useEffect(() => {
    setLocalOverrides((prev) => {
      const next: Partial<StudentProfile> = {};
      for (const [key, value] of Object.entries(prev)) {
        if ((profile as any)[key] !== value) next[key as keyof StudentProfile] = value as any;
      }
      return next;
    });
  }, [profile]);

  const persist = useCallback(
    (next: ChatMessage[]) => {
      if (user) storage.setJSON(chatStorageKey(user.id), next);
    },
    [user]
  );

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const userMessage: ChatMessage = {
        id: `msg_${Date.now()}_u`,
        role: 'user',
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => {
        const next = [...prev, userMessage];
        persist(next);
        return next;
      });
      setIsSending(true);

      try {
        const { assistantMessage, extractedFields, suggestedEscalation } = await runTurn({
          history: messages,
          userMessage: trimmed,
          knownProfile: effectiveProfile,
        });

        if (Object.keys(extractedFields).length > 0) {
          // Apply immediately so the conversation can keep moving...
          setLocalOverrides((prev) => ({ ...prev, ...extractedFields }));
          // ...then try to persist to the backend in the background. A
          // failure here (flaky network, backend restart, etc.) is logged
          // but must never block Edu's reply from appearing — the local
          // override above already keeps the conversation correct, and
          // this will retry implicitly next time updateProfile succeeds.
          updateProfile(extractedFields).catch((err) => {
            console.warn('Profile sync failed (will not block the chat):', err);
          });
        }
        if (suggestedEscalation) setEscalated(true);

        setMessages((prev) => {
          const next = [...prev, assistantMessage];
          persist(next);
          return next;
        });
      } catch (err) {
        console.warn('Edu turn failed:', err);
        setMessages((prev) => {
          const next: ChatMessage[] = [
            ...prev,
            {
              id: `msg_${Date.now()}_err`,
              role: 'assistant',
              content:
                "Sorry, something went wrong on my end just now — could you try sending that again?",
              createdAt: new Date().toISOString(),
            },
          ];
          persist(next);
          return next;
        });
      } finally {
        setIsSending(false);
      }
    },
    [messages, effectiveProfile, persist, updateProfile]
  );

  const resetConversation = useCallback(() => {
    const fresh = [openingGreeting()];
    setMessages(fresh);
    setEscalated(false);
    setLocalOverrides({});
    persist(fresh);
  }, [persist]);

  return (
    <ChatContext.Provider
      value={{
        agentName: AGENT_NAME,
        messages,
        isSending,
        escalated,
        completeness: profileCompleteness(effectiveProfile),
        sendMessage,
        resetConversation,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export function useChat(): ChatContextValue {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used within ChatProvider');
  return ctx;
}
