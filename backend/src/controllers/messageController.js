import { Message } from '../models/Message.js';
import { Chat } from '../models/Chat.js';
import { minioHelpers } from '../config/minio.js';
import fs from 'fs';

export const messageController = {
  // Send message
  async sendMessage(req, res) {
    try {
      const { chatId, content, encryptedContent, type, replyTo } = req.body;
      const senderId = req.user.userId;

      // Check if user is member of chat
      const isMember = await Chat.isMember(chatId, senderId);
      if (!isMember) {
        return res.status(403).json({ error: 'Access denied' });
      }

      let fileUrl = null;
      let fileName = null;
      let fileSize = null;

      // Handle file upload
      if (req.file) {
        const minioFileName = `messages/${chatId}/${Date.now()}-${req.file.originalname}`;
        await minioHelpers.uploadFile(minioFileName, req.file.path);
        fileUrl = minioFileName;
        fileName = req.file.originalname;
        fileSize = req.file.size;

        // Delete temporary file
        fs.unlinkSync(req.file.path);
      }

      const message = await Message.create({
        chatId,
        senderId,
        content,
        encryptedContent,
        type: type || 'text',
        fileUrl,
        fileName,
        fileSize,
        replyTo,
      });

      // Get full message with sender info
      const fullMessage = await Message.findById(message.id);

      // Emit socket event so all chat members receive the message in real-time
      const io = req.app.get('io');
      if (io) {
        io.to(`chat:${chatId}`).emit('message:new', fullMessage);
      }

      res.status(201).json({ message: fullMessage });
    } catch (error) {
      console.error('Send message error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get messages
  async getMessages(req, res) {
    try {
      const { chatId } = req.params;
      const { limit = 50, offset = 0 } = req.query;
      const userId = req.user.userId;

      // Check if user is member
      const isMember = await Chat.isMember(chatId, userId);
      if (!isMember) {
        return res.status(403).json({ error: 'Access denied' });
      }

      const messages = await Message.findByChatId(chatId, parseInt(limit), parseInt(offset));
      res.json({ messages });
    } catch (error) {
      console.error('Get messages error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Edit message
  async editMessage(req, res) {
    try {
      const { messageId } = req.params;
      const { content } = req.body;
      const userId = req.user.userId;

      const message = await Message.findById(messageId);
      if (!message) {
        return res.status(404).json({ error: 'Message not found' });
      }

      // Check if user is the sender
      if (message.sender.id !== userId) {
        return res.status(403).json({ error: 'Access denied' });
      }

      const updatedMessage = await Message.update(messageId, content);
      const fullMessage = await Message.findById(messageId);

      res.json({ message: fullMessage });
    } catch (error) {
      console.error('Edit message error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Delete message
  async deleteMessage(req, res) {
    try {
      const { messageId } = req.params;
      const userId = req.user.userId;

      const message = await Message.findById(messageId);
      if (!message) {
        return res.status(404).json({ error: 'Message not found' });
      }

      // Check if user is the sender
      if (message.sender.id !== userId) {
        return res.status(403).json({ error: 'Access denied' });
      }

      await Message.delete(messageId);
      res.json({ message: 'Message deleted successfully' });
    } catch (error) {
      console.error('Delete message error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Mark message as read
  async markAsRead(req, res) {
    try {
      const { messageId } = req.params;
      const userId = req.user.userId;

      await Message.markAsRead(messageId, userId);
      res.json({ message: 'Message marked as read' });
    } catch (error) {
      console.error('Mark as read error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Search messages
  async searchMessages(req, res) {
    try {
      const { chatId } = req.params;
      const { query, limit = 50 } = req.query;
      const userId = req.user.userId;

      // Check if user is member
      const isMember = await Chat.isMember(chatId, userId);
      if (!isMember) {
        return res.status(403).json({ error: 'Access denied' });
      }

      if (!query || query.length < 2) {
        return res.status(400).json({ error: 'Query must be at least 2 characters' });
      }

      const messages = await Message.search(chatId, query, parseInt(limit));
      res.json({ messages });
    } catch (error) {
      console.error('Search messages error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Forward message
  async forwardMessage(req, res) {
    try {
      const { messageId } = req.params;
      const { chatId } = req.body;
      const userId = req.user.userId;

      // Check if user is member of both chats
      const originalMessage = await Message.findById(messageId);
      if (!originalMessage) {
        return res.status(404).json({ error: 'Message not found' });
      }

      const isSourceMember = await Chat.isMember(originalMessage.chat_id, userId);
      const isTargetMember = await Chat.isMember(chatId, userId);

      if (!isSourceMember || !isTargetMember) {
        return res.status(403).json({ error: 'Access denied' });
      }

      // Create forwarded message
      const message = await Message.create({
        chatId,
        senderId: userId,
        content: originalMessage.content,
        type: originalMessage.type,
        fileUrl: originalMessage.file_url,
        fileName: originalMessage.file_name,
        fileSize: originalMessage.file_size,
        forwardedFrom: messageId,
      });

      const fullMessage = await Message.findById(message.id);
      res.status(201).json({ message: fullMessage });
    } catch (error) {
      console.error('Forward message error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get file URL
  async getFileUrl(req, res) {
    try {
      const { messageId } = req.params;
      const userId = req.user.userId;

      const message = await Message.findById(messageId);
      if (!message) {
        return res.status(404).json({ error: 'Message not found' });
      }

      // Check if user is member
      const isMember = await Chat.isMember(message.chat_id, userId);
      if (!isMember) {
        return res.status(403).json({ error: 'Access denied' });
      }

      if (!message.file_url) {
        return res.status(404).json({ error: 'No file attached to this message' });
      }

      const url = await minioHelpers.getFileUrl(message.file_url);
      res.json({ url });
    } catch (error) {
      console.error('Get file URL error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
};
