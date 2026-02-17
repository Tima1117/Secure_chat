import { create } from 'zustand';
import type { Chat, Message, TypingIndicator } from '@/types';
import { chatAPI, messageAPI } from '@/services/api';
import { socketService } from '@/services/socket';

interface ChatState {
  chats: Chat[];
  currentChat: Chat | null;
  messages: Record<string, Message[]>;
  typingUsers: Record<string, TypingIndicator[]>;
  isLoading: boolean;
  error: string | null;

  loadChats: () => Promise<void>;
  selectChat: (chatId: string) => Promise<void>;
  createChat: (data: {
    type: 'private' | 'group' | 'channel';
    name?: string;
    description?: string;
    memberIds: string[];
  }) => Promise<Chat>;
  loadMessages: (chatId: string) => Promise<void>;
  sendMessage: (data: {
    chatId: string;
    content?: string;
    encryptedContent?: string;
    type?: string;
    replyTo?: string;
    file?: File;
  }) => Promise<void>;
  addMessage: (message: Message) => void;
  updateMessage: (message: Message) => void;
  deleteMessage: (messageId: string) => void;
  addTypingUser: (data: TypingIndicator) => void;
  removeTypingUser: (chatId: string, userId: string) => void;
  deleteChat: (chatId: string) => Promise<void>;
  addChat: (chat: Chat) => void;
  removeChat: (chatId: string) => void;
  clearError: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  chats: [],
  currentChat: null,
  messages: {},
  typingUsers: {},
  isLoading: false,
  error: null,

  loadChats: async () => {
    try {
      set({ isLoading: true, error: null });
      const response = await chatAPI.getUserChats();
      set({ chats: response.chats, isLoading: false });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to load chats',
        isLoading: false,
      });
    }
  },

  selectChat: async (chatId: string) => {
    try {
      set({ isLoading: true, error: null });
      
      const response = await chatAPI.getChat(chatId);
      set({ currentChat: response.chat, isLoading: false });

      // Join chat room
      socketService.joinChat(chatId);

      // Load messages if not already loaded
      if (!get().messages[chatId]) {
        await get().loadMessages(chatId);
      }
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to load chat',
        isLoading: false,
      });
    }
  },

  createChat: async (data) => {
    try {
      set({ isLoading: true, error: null });
      const response = await chatAPI.createChat(data);
      
      set((state) => ({
        chats: [response.chat, ...state.chats],
        isLoading: false,
      }));

      return response.chat;
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to create chat',
        isLoading: false,
      });
      throw error;
    }
  },

  loadMessages: async (chatId: string) => {
    try {
      const response = await messageAPI.getMessages(chatId);
      set((state) => ({
        messages: {
          ...state.messages,
          [chatId]: response.messages,
        },
      }));
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to load messages',
      });
    }
  },

  sendMessage: async (data) => {
    try {
      if (data.file) {
        // File messages: send only via API (socket can't handle file uploads)
        // The backend will emit the socket event after saving
        await messageAPI.sendMessage(data);
      } else {
        // Text messages: send via socket for real-time delivery
        const tempId = `temp-${Date.now()}`;
        socketService.sendMessage({
          ...data,
          tempId,
        });
      }
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to send message',
      });
      throw error;
    }
  },

  addMessage: (message: Message) => {
    set((state) => {
      const chatMessages = state.messages[message.chat_id] || [];
      
      // Check if message already exists
      const exists = chatMessages.some(m => m.id === message.id);
      if (exists) return state;

      return {
        messages: {
          ...state.messages,
          [message.chat_id]: [...chatMessages, message],
        },
      };
    });
  },

  updateMessage: (message: Message) => {
    set((state) => {
      const chatMessages = state.messages[message.chat_id] || [];
      
      return {
        messages: {
          ...state.messages,
          [message.chat_id]: chatMessages.map(m =>
            m.id === message.id ? message : m
          ),
        },
      };
    });
  },

  deleteMessage: (messageId: string) => {
    set((state) => {
      const newMessages: Record<string, Message[]> = {};
      
      Object.entries(state.messages).forEach(([chatId, messages]) => {
        newMessages[chatId] = messages.filter(m => m.id !== messageId);
      });

      return { messages: newMessages };
    });
  },

  addTypingUser: (data: TypingIndicator) => {
    set((state) => {
      const chatTyping = state.typingUsers[data.chatId] || [];
      
      // Check if user is already typing
      const exists = chatTyping.some(t => t.userId === data.userId);
      if (exists) return state;

      return {
        typingUsers: {
          ...state.typingUsers,
          [data.chatId]: [...chatTyping, data],
        },
      };
    });
  },

  removeTypingUser: (chatId: string, userId: string) => {
    set((state) => {
      const chatTyping = state.typingUsers[chatId] || [];
      
      return {
        typingUsers: {
          ...state.typingUsers,
          [chatId]: chatTyping.filter(t => t.userId !== userId),
        },
      };
    });
  },

  deleteChat: async (chatId: string) => {
    try {
      await chatAPI.deleteChat(chatId);
      
      set((state) => ({
        chats: state.chats.filter(c => c.id !== chatId),
        currentChat: state.currentChat?.id === chatId ? null : state.currentChat,
        messages: {
          ...state.messages,
          [chatId]: undefined,
        },
      }));
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to delete chat',
      });
      throw error;
    }
  },

  addChat: (chat: Chat) => {
    set((state) => {
      // Check if chat already exists
      const exists = state.chats.some(c => c.id === chat.id);
      if (exists) return state;
      
      return {
        chats: [chat, ...state.chats],
      };
    });
  },

  removeChat: (chatId: string) => {
    set((state) => ({
      chats: state.chats.filter(c => c.id !== chatId),
      currentChat: state.currentChat?.id === chatId ? null : state.currentChat,
      messages: {
        ...state.messages,
        [chatId]: undefined,
      },
    }));
  },

  clearError: () => set({ error: null }),
}));
