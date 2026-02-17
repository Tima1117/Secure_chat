import { Chat } from '../models/Chat.js';
import { Message } from '../models/Message.js';

export const chatController = {
  // Create new chat
  async createChat(req, res) {
    try {
      const { type, name, description, memberIds } = req.body;
      const createdBy = req.user.userId;

      // Add creator to members if not included
      if (!memberIds.includes(createdBy)) {
        memberIds.push(createdBy);
      }

      // For private chats, check if chat already exists
      if (type === 'private' && memberIds.length === 2) {
        const [user1Id, user2Id] = memberIds;
        const existingChat = await Chat.findPrivateChat(user1Id, user2Id);
        
        if (existingChat) {
          return res.json({ chat: existingChat });
        }
      }

      const chat = await Chat.create({
        type,
        name,
        description,
        createdBy,
        memberIds,
      });

      // Notify all members about new chat via Socket.io
      const io = req.app.get('io');
      if (io) {
        memberIds.forEach(memberId => {
          io.to(`user:${memberId}`).emit('chat:created', { chat });
        });
      }

      res.status(201).json({ chat });
    } catch (error) {
      console.error('Create chat error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get user's chats
  async getUserChats(req, res) {
    try {
      const userId = req.user.userId;
      const chats = await Chat.findByUserId(userId);

      res.json({ chats });
    } catch (error) {
      console.error('Get user chats error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get chat by ID
  async getChat(req, res) {
    try {
      const { chatId } = req.params;
      const userId = req.user.userId;

      // Check if user is member
      const isMember = await Chat.isMember(chatId, userId);
      if (!isMember) {
        return res.status(403).json({ error: 'Access denied' });
      }

      const chat = await Chat.findById(chatId);
      if (!chat) {
        return res.status(404).json({ error: 'Chat not found' });
      }

      res.json({ chat });
    } catch (error) {
      console.error('Get chat error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Update chat
  async updateChat(req, res) {
    try {
      const { chatId } = req.params;
      const { name, description, avatarUrl } = req.body;
      const userId = req.user.userId;

      // Check if user is member
      const isMember = await Chat.isMember(chatId, userId);
      if (!isMember) {
        return res.status(403).json({ error: 'Access denied' });
      }

      const updatedChat = await Chat.update(chatId, {
        name,
        description,
        avatar_url: avatarUrl,
      });

      res.json({ chat: updatedChat });
    } catch (error) {
      console.error('Update chat error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Add member to chat
  async addMember(req, res) {
    try {
      const { chatId } = req.params;
      const { userId: newMemberId } = req.body;
      const userId = req.user.userId;

      // Check if user is member
      const isMember = await Chat.isMember(chatId, userId);
      if (!isMember) {
        return res.status(403).json({ error: 'Access denied' });
      }

      await Chat.addMember(chatId, newMemberId);
      res.json({ message: 'Member added successfully' });
    } catch (error) {
      console.error('Add member error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Remove member from chat
  async removeMember(req, res) {
    try {
      const { chatId, userId: memberToRemove } = req.params;
      const userId = req.user.userId;

      // Check if user is member
      const isMember = await Chat.isMember(chatId, userId);
      if (!isMember) {
        return res.status(403).json({ error: 'Access denied' });
      }

      await Chat.removeMember(chatId, memberToRemove);
      res.json({ message: 'Member removed successfully' });
    } catch (error) {
      console.error('Remove member error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Leave chat
  async leaveChat(req, res) {
    try {
      const { chatId } = req.params;
      const userId = req.user.userId;

      await Chat.removeMember(chatId, userId);
      res.json({ message: 'Left chat successfully' });
    } catch (error) {
      console.error('Leave chat error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Delete chat
  async deleteChat(req, res) {
    try {
      const { chatId } = req.params;
      const userId = req.user.userId;

      const chat = await Chat.findById(chatId);
      if (!chat) {
        return res.status(404).json({ error: 'Chat not found' });
      }

      // Check if user is a member
      const isMember = await Chat.isMember(chatId, userId);
      if (!isMember) {
        return res.status(403).json({ error: 'Access denied' });
      }

      // For private chats, any member can delete
      // For group chats, only creator can delete
      if (chat.type === 'group' && chat.created_by !== userId) {
        return res.status(403).json({ error: 'Only creator can delete group chats' });
      }

      // Notify all members before deletion
      const io = req.app.get('io');
      if (io) {
        chat.members.forEach(member => {
          io.to(`user:${member.id}`).emit('chat:deleted', { chatId });
        });
      }

      await Chat.delete(chatId);
      res.json({ message: 'Chat deleted successfully' });
    } catch (error) {
      console.error('Delete chat error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
};
