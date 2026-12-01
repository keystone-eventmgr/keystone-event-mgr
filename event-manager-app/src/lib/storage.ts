/**
 * Async Storage adapter for persist data
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = '@eventmanager';

export const storage = {
  setItem: async (key: string, value: string): Promise<void> => {
    await AsyncStorage.setItem(`${PREFIX}:${key}`, value);
  },

  getItem: async (key: string): Promise<string | null> => {
    return AsyncStorage.getItem(`${PREFIX}:${key}`);
  },

  removeItem: async (key: string): Promise<void> => {
    await AsyncStorage.removeItem(`${PREFIX}:${key}`);
  },

  clear: async (): Promise<void> => {
    await AsyncStorage.clear();
  },
};