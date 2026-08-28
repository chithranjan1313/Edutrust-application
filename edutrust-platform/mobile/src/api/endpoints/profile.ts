import apiClient from '../client';
import { StudentProfile } from '../../types';

export const profileApi = {
  get: () => apiClient.get<StudentProfile>('/profile').then((r) => r.data),

  update: (patch: Partial<StudentProfile>) =>
    apiClient.patch<StudentProfile>('/profile', patch).then((r) => r.data),
};
