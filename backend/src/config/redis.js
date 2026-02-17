import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
});

redisClient.on('error', (err) => {
  console.error('❌ Redis Client Error:', err);
});

redisClient.on('connect', () => {
  console.log('✅ Connected to Redis');
});

export async function initRedis() {
  await redisClient.connect();
}

// Helper functions for common operations
export const redisHelpers = {
  // Online status
  async setUserOnline(userId) {
    await redisClient.set(`user:${userId}:online`, 'true', { EX: 300 }); // 5 minutes
    await redisClient.set(`user:${userId}:last_seen`, Date.now().toString());
  },

  async setUserOffline(userId) {
    await redisClient.del(`user:${userId}:online`);
    await redisClient.set(`user:${userId}:last_seen`, Date.now().toString());
  },

  async isUserOnline(userId) {
    const online = await redisClient.get(`user:${userId}:online`);
    return online === 'true';
  },

  async getLastSeen(userId) {
    const lastSeen = await redisClient.get(`user:${userId}:last_seen`);
    return lastSeen ? parseInt(lastSeen) : null;
  },

  // Typing indicators
  async setTyping(chatId, userId) {
    await redisClient.setEx(`typing:${chatId}:${userId}`, 5, 'true'); // 5 seconds
  },

  async getTypingUsers(chatId) {
    const keys = await redisClient.keys(`typing:${chatId}:*`);
    return keys.map(key => key.split(':')[2]);
  },

  // Session management
  async setSession(userId, socketId) {
    await redisClient.set(`session:${userId}`, socketId);
  },

  async getSession(userId) {
    return await redisClient.get(`session:${userId}`);
  },

  async deleteSession(userId) {
    await redisClient.del(`session:${userId}`);
  },

  // Rate limiting
  async checkRateLimit(key, limit, window) {
    const current = await redisClient.incr(key);
    if (current === 1) {
      await redisClient.expire(key, window);
    }
    return current <= limit;
  },

  // Caching
  async cache(key, value, ttl = 3600) {
    await redisClient.setEx(key, ttl, JSON.stringify(value));
  },

  async getCache(key) {
    const value = await redisClient.get(key);
    return value ? JSON.parse(value) : null;
  },

  async deleteCache(key) {
    await redisClient.del(key);
  },
};

export default redisClient;
