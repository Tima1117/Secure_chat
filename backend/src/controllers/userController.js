import { User } from '../models/User.js';
import { minioHelpers } from '../config/minio.js';
import fs from 'fs';

export const userController = {
  // Get user profile
  async getProfile(req, res) {
    try {
      const { userId } = req.params;
      const user = await User.findById(userId);

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({ user });
    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Update user profile
  async updateProfile(req, res) {
    try {
      const { displayName, bio, publicKey } = req.body;
      const userId = req.user.userId;

      const updatedUser = await User.update(userId, {
        display_name: displayName,
        bio,
        public_key: publicKey,
      });

      res.json({ user: updatedUser });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Upload avatar
  async uploadAvatar(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const userId = req.user.userId;
      const fileName = `avatars/${userId}-${Date.now()}.${req.file.originalname.split('.').pop()}`;

      // Upload to MinIO
      await minioHelpers.uploadFile(fileName, req.file.path);

      // Get URL
      const avatarUrl = await minioHelpers.getFileUrl(fileName);

      // Update user
      const updatedUser = await User.update(userId, { avatar_url: fileName });

      // Delete temporary file
      fs.unlinkSync(req.file.path);

      res.json({ 
        user: updatedUser,
        avatarUrl,
      });
    } catch (error) {
      console.error('Upload avatar error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Search users
  async searchUsers(req, res) {
    try {
      const { query, limit = 20 } = req.query;

      if (!query || query.length < 2) {
        return res.status(400).json({ error: 'Query must be at least 2 characters' });
      }

      const users = await User.search(query, parseInt(limit));
      res.json({ users });
    } catch (error) {
      console.error('Search users error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get user's public key
  async getPublicKey(req, res) {
    try {
      const { userId } = req.params;
      const user = await User.findById(userId);

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({ publicKey: user.public_key });
    } catch (error) {
      console.error('Get public key error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Update public key
  async updatePublicKey(req, res) {
    try {
      const { publicKey } = req.body;
      const userId = req.user.userId;

      const updatedUser = await User.update(userId, { public_key: publicKey });
      res.json({ user: updatedUser });
    } catch (error) {
      console.error('Update public key error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
};
