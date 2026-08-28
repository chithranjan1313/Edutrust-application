import apiClient from '../client';
import { ChatMessage, SOPDraft, StudentProfile } from '../../types';

export interface AiChatResponse {
  message: ChatMessage;
  extractedFields: Partial<StudentProfile>;
  profileComplete: boolean;
  suggestedEscalation: boolean;
}

export const aiApi = {
  // Sends the running transcript + latest user turn; backend (or the local
  // MockLLMProvider fallback in src/ai) returns Edu's reply plus any fields
  // it extracted from the conversation so far.
  sendMessage: (history: ChatMessage[], latestMessage: string) =>
    apiClient
      .post<AiChatResponse>('/ai/chat', { history, message: latestMessage })
      .then((r) => r.data),

  generateSop: (payload: { universityId?: string; goals?: string; experience?: string }) =>
    apiClient.post<SOPDraft>('/ai/generate-sop', payload).then((r) => r.data),

  summarizePreferences: () =>
    apiClient.post('/ai/summarize-preferences').then((r) => r.data),
};
