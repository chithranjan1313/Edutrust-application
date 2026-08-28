import apiClient from '../client';
import { ShortlistEntry, University } from '../../types';

export const universitiesApi = {
  recommend: () =>
    apiClient.get<University[]>('/universities/recommendations').then((r) => r.data),

  getShortlist: () =>
    apiClient.get<ShortlistEntry[]>('/universities/shortlist').then((r) => r.data),

  addToShortlist: (universityId: string) =>
    apiClient
      .post<ShortlistEntry>('/universities/shortlist', { universityId })
      .then((r) => r.data),

  removeFromShortlist: (universityId: string) =>
    apiClient.delete(`/universities/shortlist/${universityId}`).then((r) => r.data),
};
