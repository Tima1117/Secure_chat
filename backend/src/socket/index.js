import { Server } from 'socket.io';
import { verifyToken } from '../utils/jwt.js';
import { redisHelpers } from '../config/redis.js';
import { Message } from '../models/Message.js';
import { Chat } from '../models/Chat.js';
import { User } from '../models/User.js';

export function initializeSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
      credentials: true,
    },
  });

  // Store io instance globally for access in other modules
  global.io = io;

  // Authentication middleware
  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('Authentication error'));
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return next(new Error('Invalid token'));
    }

    socket.userId = decoded.userId;
    socket.username = decoded.username;
    next();
  });

  io.on('connection', async (socket) => {
    console.log(`✅ User connected: ${socket.username} (${socket.userId})`);

    // Set user online
    await redisHelpers.setUserOnline(socket.userId);
    await User.setOnlineStatus(socket.userId, true);
    await redisHelpers.setSession(socket.userId, socket.id);

    // Join user's personal room (for direct notifications)
    socket.join(`user:${socket.userId}`);

    // Join user's chats
    const userChats = await Chat.findByUserId(socket.userId);
    userChats.forEach(chat => {
      socket.join(`chat:${chat.id}`);
    });

    // Broadcast online status
    io.emit('user:online', { userId: socket.userId });

    // Handle joining a chat
    socket.on('chat:join', async (chatId) => {
      try {
        const isMember = await Chat.isMember(chatId, socket.userId);
        if (isMember) {
          socket.join(`chat:${chatId}`);
          console.log(`User ${socket.username} joined chat ${chatId}`);
        }
      } catch (error) {
        console.error('Error joining chat:', error);
      }
    });

    // Handle leaving a chat
    socket.on('chat:leave', (chatId) => {
      socket.leave(`chat:${chatId}`);
      console.log(`User ${socket.username} left chat ${chatId}`);
    });

    // Handle sending message
    socket.on('message:send', async (data) => {
      try {
        const { chatId, content, encryptedContent, type, replyTo } = data;

        // Check if user is member
        const isMember = await Chat.isMember(chatId, socket.userId);
        if (!isMember) {
          socket.emit('error', { message: 'Access denied' });
          return;
        }

        // Create message
        const message = await Message.create({
          chatId,
          senderId: socket.userId,
          content,
          encryptedContent,
          type: type || 'text',
          replyTo,
        });

        // Get full message with sender info
        const fullMessage = await Message.findById(message.id);

        // Broadcast to chat members
        io.to(`chat:${chatId}`).emit('message:new', fullMessage);

        // Send delivery confirmation to sender
        socket.emit('message:sent', { tempId: data.tempId, message: fullMessage });
      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle typing indicator
    socket.on('typing:start', async (chatId) => {
      try {
        await redisHelpers.setTyping(chatId, socket.userId);
        socket.to(`chat:${chatId}`).emit('typing:start', {
          chatId,
          userId: socket.userId,
          username: socket.username,
        });
      } catch (error) {
        console.error('Error setting typing:', error);
      }
    });

    socket.on('typing:stop', (chatId) => {
      socket.to(`chat:${chatId}`).emit('typing:stop', {
        chatId,
        userId: socket.userId,
      });
    });

    // Handle message read
    socket.on('message:read', async (data) => {
      try {
        const { messageId, chatId } = data;
        await Message.markAsRead(messageId, socket.userId);

        // Notify sender
        const message = await Message.findById(messageId);
        if (message && message.sender.id !== socket.userId) {
          const senderSocketId = await redisHelpers.getSession(message.sender.id);
          if (senderSocketId) {
            io.to(senderSocketId).emit('message:read', {
              messageId,
              chatId,
              userId: socket.userId,
            });
          }
        }
      } catch (error) {
        console.error('Error marking message as read:', error);
      }
    });

    // Handle message edit
    socket.on('message:edit', async (data) => {
      try {
        const { messageId, content } = data;
        
        const message = await Message.findById(messageId);
        if (!message || message.sender.id !== socket.userId) {
          socket.emit('error', { message: 'Access denied' });
          return;
        }

        await Message.update(messageId, content);
        const updatedMessage = await Message.findById(messageId);

        io.to(`chat:${message.chat_id}`).emit('message:edited', updatedMessage);
      } catch (error) {
        console.error('Error editing message:', error);
        socket.emit('error', { message: 'Failed to edit message' });
      }
    });

    // Handle message delete
    socket.on('message:delete', async (messageId) => {
      try {
        const message = await Message.findById(messageId);
        if (!message || message.sender.id !== socket.userId) {
          socket.emit('error', { message: 'Access denied' });
          return;
        }

        await Message.delete(messageId);
        io.to(`chat:${message.chat_id}`).emit('message:deleted', { messageId });
      } catch (error) {
        console.error('Error deleting message:', error);
        socket.emit('error', { message: 'Failed to delete message' });
      }
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log(`❌ User disconnected: ${socket.username}`);
      
      await redisHelpers.setUserOffline(socket.userId);
      await User.setOnlineStatus(socket.userId, false);
      await redisHelpers.deleteSession(socket.userId);

      // Broadcast offline status
      io.emit('user:offline', { 
        userId: socket.userId,
        lastSeen: Date.now(),
      });
    });
  });

  return io;
}
