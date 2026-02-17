import { create } from 'zustand';

interface Chat {
  id: string;
  type: 'private' | 'group';
  name?: string;
  members?: any[];
  last_message?: any;
}

interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  sender: {
    id: string;
    display_name: string;
  };
  content: string;
  type: string;
  created_at: string;
}

interface ChatState {
  chats: Chat[];
  currentChat: Chat | null;
  messages: Record<string, Message[]>;
  
  loadChats: () => Promise<void>;
  selectChat: (chatId: string) => Promise<void>;
  sendMessage: (data: {
    chatId: string;
    content: string;
    type: string;
  }) => Promise<void>;
}

export const useChatStore = create<ChatState>((set, get) => ({
  chats: [],
  currentChat: null,
  messages: {},

  loadChats: async () => {
    // TODO: Implement API call
    // Mock data
    set({
      chats: [
        {
          id: '1',
          type: 'private',
          members: [
            { id: '2', display_name: 'John Doe' },
          ],
          last_message: {
            content: 'Hello!',
          },
        },
      ],
    });
  },

  selectChat: async (chatId: string) => {
    const chat = get().chats.find(c => c.id === chatId);
    if (chat) {
      set({ currentChat: chat });
      
      // Load messages if not loaded
      if (!get().messages[chatId]) {
        // TODO: Load messages from API
        set((state) => ({
          messages: {
            ...state.messages,
            [chatId]: [],
          },
        }));
      }
    }
  },

  sendMessage: async (data) => {
    // TODO: Implement API call and socket
    const message: Message = {
      id: Date.now().toString(),
      chat_id: data.chatId,
      sender_id: '1',
      sender: {
        id: '1',
        display_name: 'Me',
      },
      content: data.content,
      type: data.type,
      created_at: new Date().toISOString(),
    };

    set((state) => ({
      messages: {
        ...state.messages,
        [data.chatId]: [message, ...(state.messages[data.chatId] || [])],
      },
    }));
  },
}));
