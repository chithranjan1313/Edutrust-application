import axios, { AxiosInstance } from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Resolve backend URL for Expo Go / simulators / production.
 *
 * Priority:
 *  1. EXPO_PUBLIC_API_URL (explicit)
 *  2. app.json extra.apiUrl (if not localhost)
 *  3. Auto: Expo debugger host (LAN IP of the machine running Metro)
 *  4. Android emulator loopback 10.0.2.2
 *  5. localhost (iOS simulator / web only)
 */
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, '');

  const fromExtra = (Constants.expoConfig?.extra?.apiUrl as string | undefined)?.trim();
  if (fromExtra && !fromExtra.includes('localhost') && !fromExtra.includes('127.0.0.1')) {
    return fromExtra.replace(/\/$/, '');
  }

  // Expo Go: hostUri looks like "192.168.1.5:8081"
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
    (Constants as any).manifest?.debuggerHost ||
    '';

  if (hostUri) {
    const host = String(hostUri).split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:8000`;
    }
  }

  if (Platform.OS === 'android') {
    // Android emulator maps host machine localhost → 10.0.2.2
    return 'http://10.0.2.2:8000';
  }

  return (fromExtra || 'http://localhost:8000').replace(/\/$/, '');
}

const API_URL = resolveApiUrl();

export const STORAGE_KEYS = {
  accessToken: 'edutrust.accessToken',
  refreshToken: 'edutrust.refreshToken',
  user: 'edutrust.user',
};

export { API_URL };

export function getErrorMessage(e: any): string {
  if (e?.response?.data?.detail) {
    const d = e.response.data.detail;
    return typeof d === 'string' ? d : JSON.stringify(d);
  }
  if (e?.code === 'ECONNABORTED') {
    return `Request timed out reaching ${API_URL}. Is the backend running and reachable from this device?`;
  }
  if (e?.message === 'Network Error' || !e?.response) {
    return (
      `Couldn't reach the backend at ${API_URL}. ` +
      `On a physical phone, localhost will not work. ` +
      `1) Start backend: uvicorn app.main:app --host 0.0.0.0 --port 8000 ` +
      `2) Set EXPO_PUBLIC_API_URL=http://YOUR_PC_LAN_IP:8000 and restart Expo.`
    );
  }
  return e?.message ?? 'Something went wrong. Please try again.';
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem(STORAGE_KEYS.accessToken);
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error?.response?.status === 401) {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.accessToken,
        STORAGE_KEYS.refreshToken,
        STORAGE_KEYS.user,
      ]);
    }
    return Promise.reject(error);
  }
);

export default apiClient;
