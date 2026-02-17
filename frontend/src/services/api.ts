import axios from 'axios';
import type { AuthResponse, User, Chat, Message } from '@/types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 403 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        const response = await axios.post(`${API_URL}/api/auth/refresh`, {
          refreshToken,
        });

        const { accessToken, refreshToken: newRefreshToken } = response.data;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', newRefreshToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: async (data: {
    username: string;
    email?: string;
    phone?: string;
    password: string;
    displayName?: string;
    publicKey?: string;
  }): Promise<AuthResponse> => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  login: async (data: {
    username?: string;
    email?: string;
    phone?: string;
    password: string;
  }): Promise<AuthResponse> => {
    const response = await api.post('/auth/login', data);
    return response.data;
  },

  logout: async (refreshToken: string): Promise<void> => {
    await api.post('/auth/logout', { refreshToken });
  },

  me: async (): Promise<{ user: User }> => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  sendVerificationCode: async (data: { email?: string; phone?: string }): Promise<void> => {
    await api.post('/auth/send-code', data);
  },

  verifyCode: async (data: { email?: string; phone?: string; code: string }): Promise<void> => {
    await api.post('/auth/verify-code', data);
  },
};

// User API
export const userAPI = {
  getProfile: async (userId: string): Promise<{ user: User }> => {
    const response = await api.get(`/users/${userId}`);
    return response.data;
  },

  updateProfile: async (data: {
    displayName?: string;
    bio?: string;
    publicKey?: string;
  }): Promise<{ user: User }> => {
    const response = await api.put('/users/profile', data);
    return response.data;
  },

  uploadAvatar: async (file: File): Promise<{ user: User; avatarUrl: string }> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post('/users/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  searchUsers: async (query: string, limit = 20): Promise<{ users: User[] }> => {
    const response = await api.get('/users/search', {
      params: { query, limit },
    });
    return response.data;
  },

  getPublicKey: async (userId: string): Promise<{ publicKey: string }> => {
    const response = await api.get(`/users/${userId}/public-key`);
    return response.data;
  },

  updatePublicKey: async (publicKey: string): Promise<{ user: User }> => {
    const response = await api.put('/users/public-key', { publicKey });
    return response.data;
  },
};

// Chat API
export const chatAPI = {
  createChat: async (data: {
    type: 'private' | 'group' | 'channel';
    name?: string;
    description?: string;
    memberIds: string[];
  }): Promise<{ chat: Chat }> => {
    const response = await api.post('/chats', data);
    return response.data;
  },

  getUserChats: async (): Promise<{ chats: Chat[] }> => {
    const response = await api.get('/chats');
    return response.data;
  },

  getChat: async (chatId: string): Promise<{ chat: Chat }> => {
    const response = await api.get(`/chats/${chatId}`);
    return response.data;
  },

  updateChat: async (
    chatId: string,
    data: { name?: string; description?: string; avatarUrl?: string }
  ): Promise<{ chat: Chat }> => {
    const response = await api.put(`/chats/${chatId}`, data);
    return response.data;
  },

  addMember: async (chatId: string, userId: string): Promise<void> => {
    await api.post(`/chats/${chatId}/members`, { userId });
  },

  removeMember: async (chatId: string, userId: string): Promise<void> => {
    await api.delete(`/chats/${chatId}/members/${userId}`);
  },

  leaveChat: async (chatId: string): Promise<void> => {
    await api.post(`/chats/${chatId}/leave`);
  },

  deleteChat: async (chatId: string): Promise<void> => {
    await api.delete(`/chats/${chatId}`);
  },
};

// Message API
export const messageAPI = {
  sendMessage: async (data: {
    chatId: string;
    content?: string;
    encryptedContent?: string;
    type?: string;
    replyTo?: string;
    file?: File;
  }): Promise<{ message: Message }> => {
    const formData = new FormData();
    formData.append('chatId', data.chatId);
    if (data.content) formData.append('content', data.content);
    if (data.encryptedContent) formData.append('encryptedContent', data.encryptedContent);
    if (data.type) formData.append('type', data.type);
    if (data.replyTo) formData.append('replyTo', data.replyTo);
    if (data.file) formData.append('file', data.file);

    const response = await api.post('/messages', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getMessages: async (chatId: string, limit = 50, offset = 0): Promise<{ messages: Message[] }> => {
    const response = await api.get(`/messages/chat/${chatId}`, {
      params: { limit, offset },
    });
    return response.data;
  },

  editMessage: async (messageId: string, content: string): Promise<{ message: Message }> => {
    const response = await api.put(`/messages/${messageId}`, { content });
    return response.data;
  },

  deleteMessage: async (messageId: string): Promise<void> => {
    await api.delete(`/messages/${messageId}`);
  },

  markAsRead: async (messageId: string): Promise<void> => {
    await api.post(`/messages/${messageId}/read`);
  },

  searchMessages: async (chatId: string, query: string, limit = 50): Promise<{ messages: Message[] }> => {
    const response = await api.get(`/messages/chat/${chatId}/search`, {
      params: { query, limit },
    });
    return response.data;
  },

  forwardMessage: async (messageId: string, chatId: string): Promise<{ message: Message }> => {
    const response = await api.post(`/messages/${messageId}/forward`, { chatId });
    return response.data;
  },

  getFileUrl: async (messageId: string): Promise<{ url: string }> => {
    const response = await api.get(`/messages/${messageId}/file`);
    return response.data;
  },
};

export default api;
