import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Note: Import API and socket services from web version or create mobile-specific ones

interface User {
  id: string;
  username: string;
  display_name: string;
  avatar_url?: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  login: (username: string, password: string) => Promise<void>;
  register: (data: {
    username: string;
    email?: string;
    password: string;
    displayName?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: false,

  login: async (username: string, password: string) => {
    // TODO: Implement API call
    set({ isLoading: true });
    // Mock implementation
    await AsyncStorage.setItem('accessToken', 'mock-token');
    set({
      user: { id: '1', username, display_name: username },
      accessToken: 'mock-token',
      isAuthenticated: true,
      isLoading: false,
    });
  },

  register: async (data) => {
    // TODO: Implement API call
    set({ isLoading: true });
    await AsyncStorage.setItem('accessToken', 'mock-token');
    set({
      user: { id: '1', username: data.username, display_name: data.displayName || data.username },
      accessToken: 'mock-token',
      isAuthenticated: true,
      isLoading: false,
    });
  },

  logout: async () => {
    await AsyncStorage.removeItem('accessToken');
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
    });
  },

  loadUser: async () => {
    const token = await AsyncStorage.getItem('accessToken');
    if (token) {
      // TODO: Fetch user data
      set({
        accessToken: token,
        isAuthenticated: true,
      });
    }
  },
}));
