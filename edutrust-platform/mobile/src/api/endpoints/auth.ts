import apiClient from '../client';
import { AuthTokens, User } from '../../types';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
}

export interface RequestOTPPayload {
  phone: string;
  countryCode?: string;
}

export interface RequestOTPResponse {
  success: boolean;
  message: string;
  expiresInSeconds: number;
}

export interface VerifyOTPPayload {
  phone: string;
  countryCode?: string;
  otp: string;
  firstName?: string;
  lastName?: string;
}

export interface VerifyOTPResponse {
  user: User;
  tokens: AuthTokens;
  isNewUser: boolean;
}

export const authApi = {
  register: (payload: RegisterPayload) =>
    apiClient.post<AuthResponse>('/auth/register', payload).then((r) => r.data),

  login: (payload: LoginPayload) =>
    apiClient.post<AuthResponse>('/auth/login', payload).then((r) => r.data),

  me: () => apiClient.get<User>('/auth/me').then((r) => r.data),

  requestOTP: (payload: RequestOTPPayload) =>
    apiClient
      .post<RequestOTPResponse>('/auth/request-otp', {
        phone: payload.phone,
        countryCode: payload.countryCode ?? '+91',
      })
      .then((r) => r.data),

  verifyOTP: (payload: VerifyOTPPayload) =>
    apiClient
      .post<VerifyOTPResponse>('/auth/verify-otp', {
        phone: payload.phone,
        countryCode: payload.countryCode ?? '+91',
        otp: payload.otp,
        firstName: payload.firstName,
        lastName: payload.lastName,
      })
      .then((r) => r.data),
};

export interface OAuthLoginPayload {
  provider: 'google' | 'apple' | 'linkedin' | 'meta';
  idToken?: string;
  accessToken?: string;
  firstName?: string;
  lastName?: string;
}

export const oauthApi = {
  providers: () =>
    apiClient.get<{ configured: string[]; message: string }>('/auth/oauth/providers').then((r) => r.data),

  login: (payload: OAuthLoginPayload) =>
    apiClient.post<VerifyOTPResponse>('/auth/oauth/login', payload).then((r) => r.data),
};

// Attach to authApi for convenience
(authApi as any).oauthLogin = oauthApi.login;
(authApi as any).oauthProviders = oauthApi.providers;
