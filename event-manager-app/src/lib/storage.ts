/**
 * Async Storage adapter for persist data
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = '@eventmanager';

export const storage = {
  setItem: async (key: string, value: string): Promise<void> => {
    if (typeof window === 'undefined') return;
    await AsyncStorage.setItem(`${PREFIX}:${key}`, value);
  },

  getItem: async (key: string): Promise<string | null> => {
    if (typeof window === 'undefined') return null;
    return AsyncStorage.getItem(`${PREFIX}:${key}`);
  },

  removeItem: async (key: string): Promise<void> => {
    if (typeof window === 'undefined') return;
    await AsyncStorage.removeItem(`${PREFIX}:${key}`);
  },

  clear: async (): Promise<void> => {
    if (typeof window === 'undefined') return;
    await AsyncStorage.clear();
  },
};