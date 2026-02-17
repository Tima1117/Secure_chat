export interface User {
  id: string;
  username: string;
  email?: string;
  phone?: string;
  display_name: string;
  avatar_url?: string;
  bio?: string;
  public_key?: string;
  is_online: boolean;
  last_seen: string;
  created_at: string;
  updated_at: string;
}

export interface Chat {
  id: string;
  type: 'private' | 'group' | 'channel';
  name?: string;
  description?: string;
  avatar_url?: string;
  created_by?: string;
  members: ChatMember[];
  last_message?: LastMessage;
  created_at: string;
  updated_at: string;
}

export interface ChatMember {
  id: string;
  username: string;
  display_name: string;
  avatar_url?: string;
  role: 'admin' | 'moderator' | 'member';
  is_online?: boolean;
}

export interface LastMessage {
  content: string;
  type: string;
  created_at: string;
  sender_name: string;
}

export interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  sender: {
    id: string;
    username: string;
    display_name: string;
    avatar_url?: string;
  };
  content?: string;
  encrypted_content?: string;
  type: 'text' | 'image' | 'video' | 'audio' | 'file' | 'voice' | 'sticker' | 'gif';
  file_url?: string;
  file_name?: string;
  file_size?: number;
  reply_to?: string;
  reply_message?: {
    id: string;
    content: string;
    type: string;
    sender_name: string;
  };
  forwarded_from?: string;
  is_edited: boolean;
  is_deleted: boolean;
  reads?: MessageRead[];
  created_at: string;
  updated_at: string;
}

export interface MessageRead {
  user_id: string;
  read_at: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface TypingIndicator {
  chatId: string;
  userId: string;
  username: string;
}

export interface OnlineStatus {
  userId: string;
  lastSeen?: number;
}
