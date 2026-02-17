import { User } from '../models/User.js';
import { generateAccessToken, generateRefreshToken, verifyToken } from '../utils/jwt.js';
import { generateVerificationCode } from '../utils/crypto.js';
import pool from '../config/database.js';

export const authController = {
  // Register new user
  async register(req, res) {
    try {
      const { username, email, phone, password, displayName, publicKey } = req.body;

      // Check if user already exists
      const existingUser = await User.findByUsername(username);
      if (existingUser) {
        return res.status(400).json({ error: 'Username already taken' });
      }

      if (email) {
        const existingEmail = await User.findByEmail(email);
        if (existingEmail) {
          return res.status(400).json({ error: 'Email already registered' });
        }
      }

      if (phone) {
        const existingPhone = await User.findByPhone(phone);
        if (existingPhone) {
          return res.status(400).json({ error: 'Phone already registered' });
        }
      }

      // Create user
      const user = await User.create({
        username,
        email,
        phone,
        password,
        displayName: displayName || username,
        publicKey,
      });

      // Generate tokens
      const accessToken = generateAccessToken(user.id, user.username);
      const refreshToken = generateRefreshToken(user.id);

      // Save refresh token
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
      await pool.query(
        'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
        [user.id, refreshToken, expiresAt]
      );

      res.status(201).json({
        user,
        accessToken,
        refreshToken,
      });
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Login
  async login(req, res) {
    try {
      const { username, email, phone, password } = req.body;
      const identifier = username || email || phone;

      // Find user
      const user = await User.findByCredentials(identifier);
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Verify password
      const isValidPassword = await User.verifyPassword(password, user.password_hash);
      if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Generate tokens
      const accessToken = generateAccessToken(user.id, user.username);
      const refreshToken = generateRefreshToken(user.id);

      // Save refresh token
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      await pool.query(
        'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
        [user.id, refreshToken, expiresAt]
      );

      // Remove password hash from response
      delete user.password_hash;

      res.json({
        user,
        accessToken,
        refreshToken,
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Refresh token
  async refresh(req, res) {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        return res.status(401).json({ error: 'Refresh token required' });
      }

      // Verify token
      const decoded = verifyToken(refreshToken);
      if (!decoded || decoded.type !== 'refresh') {
        return res.status(403).json({ error: 'Invalid refresh token' });
      }

      // Check if token exists in database
      const result = await pool.query(
        'SELECT * FROM refresh_tokens WHERE token = $1 AND user_id = $2 AND expires_at > NOW()',
        [refreshToken, decoded.userId]
      );

      if (result.rows.length === 0) {
        return res.status(403).json({ error: 'Invalid or expired refresh token' });
      }

      // Get user
      const user = await User.findById(decoded.userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Generate new tokens
      const accessToken = generateAccessToken(user.id, user.username);
      const newRefreshToken = generateRefreshToken(user.id);

      // Delete old refresh token and save new one
      await pool.query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
      
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      await pool.query(
        'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
        [user.id, newRefreshToken, expiresAt]
      );

      res.json({
        accessToken,
        refreshToken: newRefreshToken,
      });
    } catch (error) {
      console.error('Refresh token error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Logout
  async logout(req, res) {
    try {
      const { refreshToken } = req.body;

      if (refreshToken) {
        await pool.query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
      }

      res.json({ message: 'Logged out successfully' });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Send verification code
  async sendVerificationCode(req, res) {
    try {
      const { email, phone } = req.body;

      if (!email && !phone) {
        return res.status(400).json({ error: 'Email or phone required' });
      }

      const code = generateVerificationCode();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      // Save code to database
      await pool.query(
        'INSERT INTO verification_codes (email, phone, code, expires_at) VALUES ($1, $2, $3, $4)',
        [email, phone, code, expiresAt]
      );

      // TODO: Send code via email or SMS
      console.log(`Verification code for ${email || phone}: ${code}`);

      res.json({ message: 'Verification code sent' });
    } catch (error) {
      console.error('Send verification code error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Verify code
  async verifyCode(req, res) {
    try {
      const { email, phone, code } = req.body;

      const result = await pool.query(
        `SELECT * FROM verification_codes 
         WHERE (email = $1 OR phone = $2) 
           AND code = $3 
           AND expires_at > NOW() 
           AND verified = false
         ORDER BY created_at DESC
         LIMIT 1`,
        [email, phone, code]
      );

      if (result.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid or expired verification code' });
      }

      // Mark as verified
      await pool.query(
        'UPDATE verification_codes SET verified = true WHERE id = $1',
        [result.rows[0].id]
      );

      res.json({ message: 'Verification successful' });
    } catch (error) {
      console.error('Verify code error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  // Get current user
  async me(req, res) {
    try {
      const user = await User.findById(req.user.userId);
      
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({ user });
    } catch (error) {
      console.error('Get current user error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },
};
