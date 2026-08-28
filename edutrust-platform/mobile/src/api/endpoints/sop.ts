import apiClient from '../client';
import { SOPDraft } from '../../types';

export const sopApi = {
  list: () => apiClient.get<SOPDraft[]>('/sop').then((r) => r.data),

  update: (id: string, content: string) =>
    apiClient.patch<SOPDraft>(`/sop/${id}`, { content }).then((r) => r.data),
};
