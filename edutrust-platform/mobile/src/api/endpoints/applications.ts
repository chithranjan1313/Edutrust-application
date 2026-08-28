import apiClient from '../client';
import { Application } from '../../types';

export const applicationsApi = {
  list: () => apiClient.get<Application[]>('/applications').then((r) => r.data),

  submit: (universityId: string, sopId?: string) =>
    apiClient
      .post<Application>('/applications/submit', { universityId, sopId })
      .then((r) => r.data),
};
