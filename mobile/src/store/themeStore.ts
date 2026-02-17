import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Theme = 'light' | 'dark' | 'system';

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => Promise<void>;
  loadTheme: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: 'system',

  setTheme: async (theme: Theme) => {
    await AsyncStorage.setItem('theme', theme);
    set({ theme });
  },

  loadTheme: async () => {
    const stored = await AsyncStorage.getItem('theme');
    if (stored) {
      set({ theme: stored as Theme });
    }
  },
}));
