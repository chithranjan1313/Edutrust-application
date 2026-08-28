import AsyncStorage from '@react-native-async-storage/async-storage';

// Thin, typed wrapper so screens never call AsyncStorage.getItem/JSON.parse
// directly. Swap the implementation (e.g. for SecureStore on sensitive
// keys) in one place.
export const storage = {
  async getJSON<T>(key: string): Promise<T | null> {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },
  async setJSON<T>(key: string, value: T): Promise<void> {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  },
  async remove(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
  },
};
