import pool from '../config/database.js';
import bcrypt from 'bcryptjs';

export class User {
  static async create({ username, email, phone, password, displayName, publicKey }) {
    const passwordHash = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS) || 10);
    
    const result = await pool.query(
      `INSERT INTO users (username, email, phone, password_hash, display_name, public_key)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, username, email, phone, display_name, avatar_url, bio, public_key, created_at`,
      [username, email, phone, passwordHash, displayName, publicKey]
    );
    
    return result.rows[0];
  }

  static async findById(id) {
    const result = await pool.query(
      `SELECT id, username, email, phone, display_name, avatar_url, bio, public_key, 
              is_online, last_seen, created_at, updated_at
       FROM users WHERE id = $1`,
      [id]
    );
    
    return result.rows[0];
  }

  static async findByUsername(username) {
    const result = await pool.query(
      `SELECT * FROM users WHERE username = $1`,
      [username]
    );
    
    return result.rows[0];
  }

  static async findByEmail(email) {
    const result = await pool.query(
      `SELECT * FROM users WHERE email = $1`,
      [email]
    );
    
    return result.rows[0];
  }

  static async findByPhone(phone) {
    const result = await pool.query(
      `SELECT * FROM users WHERE phone = $1`,
      [phone]
    );
    
    return result.rows[0];
  }

  static async findByCredentials(identifier) {
    const result = await pool.query(
      `SELECT * FROM users 
       WHERE username = $1 OR email = $1 OR phone = $1`,
      [identifier]
    );
    
    return result.rows[0];
  }

  static async verifyPassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  static async update(id, data) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    });

    if (fields.length === 0) {
      return await User.findById(id);
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const result = await pool.query(
      `UPDATE users SET ${fields.join(', ')}
       WHERE id = $${paramCount}
       RETURNING id, username, email, phone, display_name, avatar_url, bio, public_key, 
                 is_online, last_seen, created_at, updated_at`,
      values
    );

    return result.rows[0];
  }

  static async setOnlineStatus(id, isOnline) {
    await pool.query(
      `UPDATE users SET is_online = $1, last_seen = CURRENT_TIMESTAMP WHERE id = $2`,
      [isOnline, id]
    );
  }

  static async search(query, limit = 20) {
    const result = await pool.query(
      `SELECT id, username, display_name, avatar_url, bio
       FROM users
       WHERE username ILIKE $1 OR display_name ILIKE $1
       LIMIT $2`,
      [`%${query}%`, limit]
    );

    return result.rows;
  }

  static async delete(id) {
    await pool.query('DELETE FROM users WHERE id = $1', [id]);
  }
}
