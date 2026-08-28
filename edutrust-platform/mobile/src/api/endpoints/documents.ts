import apiClient from '../client';
import { DocumentType, StudentDocument } from '../../types';

export const documentsApi = {
  list: () => apiClient.get<StudentDocument[]>('/documents').then((r) => r.data),

  upload: (payload: {
    type: DocumentType;
    fileName: string;
    uri: string;
    sizeBytes: number;
    base64?: string;
  }) => apiClient.post<StudentDocument>('/documents/upload', payload).then((r) => r.data),
};
