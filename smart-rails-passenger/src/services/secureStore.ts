import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export const setSecureItem = async (key: string, value: string): Promise<void> => {
  if (Platform.OS === 'web') {
    try {
      localStorage.setItem(key, value);
    } catch (err) {
      console.warn('localStorage write error:', err);
    }
  } else {
    await SecureStore.setItemAsync(key, value);
  }
};

export const getSecureItem = async (key: string): Promise<string | null> => {
  if (Platform.OS === 'web') {
    try {
      return localStorage.getItem(key);
    } catch (err) {
      console.warn('localStorage read error:', err);
      return null;
    }
  } else {
    return await SecureStore.getItemAsync(key);
  }
};

export const deleteSecureItem = async (key: string): Promise<void> => {
  if (Platform.OS === 'web') {
    try {
      localStorage.removeItem(key);
    } catch (err) {
      console.warn('localStorage delete error:', err);
    }
  } else {
    await SecureStore.deleteItemAsync(key);
  }
};
