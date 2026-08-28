import apiClient from '../client';
import { AppNotification } from '../../types';

export const notificationsApi = {
  list: () => apiClient.get<AppNotification[]>('/notifications').then((r) => r.data),

  markRead: (id: string) =>
    apiClient.patch<AppNotification>(`/notifications/${id}/read`, {}).then((r) => r.data),
};
