import { create } from 'zustand';
import type { User } from '@/types';
import { authAPI, userAPI } from '@/services/api';
import { socketService } from '@/services/socket';
import { CryptoService } from '@/utils/crypto';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  
  login: (username: string, password: string) => Promise<void>;
  register: (data: {
    username: string;
    email?: string;
    phone?: string;
    password: string;
    displayName?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: localStorage.getItem('accessToken'),
  refreshToken: localStorage.getItem('refreshToken'),
  isAuthenticated: !!localStorage.getItem('accessToken'),
  isLoading: false,
  error: null,

  login: async (username: string, password: string) => {
    try {
      set({ isLoading: true, error: null });
      
      const response = await authAPI.login({ username, password });
      
      localStorage.setItem('accessToken', response.accessToken);
      localStorage.setItem('refreshToken', response.refreshToken);
      
      // Generate E2E encryption keys if not exist
      const existingKeys = CryptoService.getStoredKeys();
      if (!existingKeys.publicKey || !existingKeys.privateKey) {
        const keyPair = await CryptoService.generateKeyPair();
        const publicKey = await CryptoService.exportPublicKey(keyPair.publicKey);
        const privateKey = await CryptoService.exportPrivateKey(keyPair.privateKey);
        CryptoService.storeKeys(publicKey, privateKey);
        
        // Update public key on server
        try {
          await userAPI.updateProfile({ publicKey });
        } catch (err) {
          console.error('Failed to update public key:', err);
        }
      }
      
      set({
        user: response.user,
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });

      // Connect to socket after successful login
      setTimeout(() => {
        socketService.connect(response.accessToken);
      }, 100);
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Login failed',
        isLoading: false,
      });
      throw error;
    }
  },

  register: async (data) => {
    try {
      set({ isLoading: true, error: null });

      // Generate E2E encryption keys
      const keyPair = await CryptoService.generateKeyPair();
      const publicKey = await CryptoService.exportPublicKey(keyPair.publicKey);
      const privateKey = await CryptoService.exportPrivateKey(keyPair.privateKey);

      const response = await authAPI.register({
        ...data,
        publicKey,
      });

      localStorage.setItem('accessToken', response.accessToken);
      localStorage.setItem('refreshToken', response.refreshToken);
      CryptoService.storeKeys(publicKey, privateKey);

      set({
        user: response.user,
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });

      // Connect to socket after successful registration
      setTimeout(() => {
        socketService.connect(response.accessToken);
      }, 100);
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Registration failed',
        isLoading: false,
      });
      throw error;
    }
  },

  logout: async () => {
    try {
      const { refreshToken } = get();
      if (refreshToken) {
        await authAPI.logout(refreshToken);
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      CryptoService.clearKeys();
      socketService.disconnect();
      
      set({
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
      });
    }
  },

  loadUser: async () => {
    try {
      const { accessToken } = get();
      if (!accessToken) {
        set({ isLoading: false, isAuthenticated: false });
        return;
      }

      set({ isLoading: true });
      const response = await authAPI.me();
      
      set({
        user: response.user,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });

      // Connect to socket after user is loaded
      setTimeout(() => {
        if (!socketService.isConnected()) {
          socketService.connect(accessToken);
        }
      }, 100);
    } catch (error: any) {
      console.error('Load user error:', error);
      
      // Если ошибка 401 или 403, значит токен невалидный
      if (error.response?.status === 401 || error.response?.status === 403) {
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          isLoading: false,
          error: null,
        });
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        socketService.disconnect();
      } else {
        // Для других ошибок просто останавливаем загрузку
        set({ isLoading: false });
      }
    }
  },

  clearError: () => set({ error: null }),
}));
