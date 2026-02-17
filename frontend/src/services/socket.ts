import { io, Socket } from 'socket.io-client';
import type { Message, TypingIndicator, OnlineStatus } from '@/types';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3001';

class SocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<Function>> = new Map();

  connect(token: string) {
    // Disconnect existing connection if any
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }

    try {
      this.socket = io(WS_URL, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      this.setupListeners();
    } catch (error) {
      console.error('Socket connection error:', error);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.listeners.clear();
  }

  private setupListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('✅ Socket connected');
      this.emit('connect', null);
    });

    this.socket.on('disconnect', () => {
      console.log('❌ Socket disconnected');
      this.emit('disconnect', null);
    });

    this.socket.on('connect_error', (error: any) => {
      console.error('Socket connection error:', error);
      this.emit('error', error);
    });

    this.socket.on('error', (error: any) => {
      console.error('Socket error:', error);
      this.emit('error', error);
    });

    // Message events
    this.socket.on('message:new', (message: Message) => {
      this.emit('message:new', message);
    });

    this.socket.on('message:sent', (data: { tempId: string; message: Message }) => {
      this.emit('message:sent', data);
    });

    this.socket.on('message:edited', (message: Message) => {
      this.emit('message:edited', message);
    });

    this.socket.on('message:deleted', (data: { messageId: string }) => {
      this.emit('message:deleted', data);
    });

    this.socket.on('message:read', (data: { messageId: string; chatId: string; userId: string }) => {
      this.emit('message:read', data);
    });

    // Typing events
    this.socket.on('typing:start', (data: TypingIndicator) => {
      this.emit('typing:start', data);
    });

    this.socket.on('typing:stop', (data: { chatId: string; userId: string }) => {
      this.emit('typing:stop', data);
    });

    // Online status events
    this.socket.on('user:online', (data: OnlineStatus) => {
      this.emit('user:online', data);
    });

    this.socket.on('user:offline', (data: OnlineStatus) => {
      this.emit('user:offline', data);
    });

    // Chat events
    this.socket.on('chat:created', (data: { chat: Chat }) => {
      this.emit('chat:created', data);
    });

    this.socket.on('chat:deleted', (data: { chatId: string }) => {
      this.emit('chat:deleted', data);
    });
  }

  // Event emitter
  on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  off(event: string, callback: Function) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.delete(callback);
    }
  }

  private emit(event: string, data: any) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach(callback => callback(data));
    }
  }

  // Socket methods
  joinChat(chatId: string) {
    if (this.socket?.connected) {
      this.socket.emit('chat:join', chatId);
    }
  }

  leaveChat(chatId: string) {
    if (this.socket?.connected) {
      this.socket.emit('chat:leave', chatId);
    }
  }

  sendMessage(data: {
    chatId: string;
    content?: string;
    encryptedContent?: string;
    type?: string;
    replyTo?: string;
    tempId: string;
  }) {
    if (this.socket?.connected) {
      this.socket.emit('message:send', data);
    }
  }

  startTyping(chatId: string) {
    if (this.socket?.connected) {
      this.socket.emit('typing:start', chatId);
    }
  }

  stopTyping(chatId: string) {
    if (this.socket?.connected) {
      this.socket.emit('typing:stop', chatId);
    }
  }

  markAsRead(messageId: string, chatId: string) {
    if (this.socket?.connected) {
      this.socket.emit('message:read', { messageId, chatId });
    }
  }

  editMessage(messageId: string, content: string) {
    if (this.socket?.connected) {
      this.socket.emit('message:edit', { messageId, content });
    }
  }

  deleteMessage(messageId: string) {
    if (this.socket?.connected) {
      this.socket.emit('message:delete', messageId);
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

export const socketService = new SocketService();
