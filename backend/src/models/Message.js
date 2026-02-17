import pool from '../config/database.js';

export class Message {
  static async create({ chatId, senderId, content, encryptedContent, type, fileUrl, fileName, fileSize, replyTo, forwardedFrom }) {
    const result = await pool.query(
      `INSERT INTO messages (chat_id, sender_id, content, encrypted_content, type, file_url, file_name, file_size, reply_to, forwarded_from)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [chatId, senderId, content, encryptedContent, type, fileUrl, fileName, fileSize, replyTo, forwardedFrom]
    );

    // Update chat's updated_at
    await pool.query(
      `UPDATE chats SET updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [chatId]
    );

    return result.rows[0];
  }

  static async findById(id) {
    const result = await pool.query(
      `SELECT m.*,
              json_build_object(
                'id', u.id,
                'username', u.username,
                'display_name', u.display_name,
                'avatar_url', u.avatar_url
              ) as sender,
              (SELECT json_build_object(
                'id', m2.id,
                'content', m2.content,
                'type', m2.type,
                'sender_name', u2.display_name
              )
              FROM messages m2
              LEFT JOIN users u2 ON m2.sender_id = u2.id
              WHERE m2.id = m.reply_to
              ) as reply_message
       FROM messages m
       LEFT JOIN users u ON m.sender_id = u.id
       WHERE m.id = $1 AND m.is_deleted = false`,
      [id]
    );

    return result.rows[0];
  }

  static async findByChatId(chatId, limit = 50, offset = 0) {
    const result = await pool.query(
      `SELECT m.*,
              json_build_object(
                'id', u.id,
                'username', u.username,
                'display_name', u.display_name,
                'avatar_url', u.avatar_url
              ) as sender,
              (SELECT json_build_object(
                'id', m2.id,
                'content', m2.content,
                'type', m2.type,
                'sender_name', u2.display_name
              )
              FROM messages m2
              LEFT JOIN users u2 ON m2.sender_id = u2.id
              WHERE m2.id = m.reply_to
              ) as reply_message,
              (SELECT json_agg(
                json_build_object(
                  'user_id', mr.user_id,
                  'read_at', mr.read_at
                )
              )
              FROM message_reads mr
              WHERE mr.message_id = m.id
              ) as reads
       FROM messages m
       LEFT JOIN users u ON m.sender_id = u.id
       WHERE m.chat_id = $1 AND m.is_deleted = false
       ORDER BY m.created_at DESC
       LIMIT $2 OFFSET $3`,
      [chatId, limit, offset]
    );

    return result.rows.reverse();
  }

  static async update(id, content) {
    const result = await pool.query(
      `UPDATE messages 
       SET content = $1, is_edited = true, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND is_deleted = false
       RETURNING *`,
      [content, id]
    );

    return result.rows[0];
  }

  static async delete(id, soft = true) {
    if (soft) {
      const result = await pool.query(
        `UPDATE messages 
         SET is_deleted = true, content = NULL, encrypted_content = NULL, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [id]
      );
      return result.rows[0];
    } else {
      await pool.query('DELETE FROM messages WHERE id = $1', [id]);
    }
  }

  static async markAsRead(messageId, userId) {
    await pool.query(
      `INSERT INTO message_reads (message_id, user_id)
       VALUES ($1, $2)
       ON CONFLICT (message_id, user_id) DO NOTHING`,
      [messageId, userId]
    );
  }

  static async getUnreadCount(chatId, userId) {
    const result = await pool.query(
      `SELECT COUNT(*) as count
       FROM messages m
       WHERE m.chat_id = $1
         AND m.sender_id != $2
         AND m.is_deleted = false
         AND NOT EXISTS (
           SELECT 1 FROM message_reads mr
           WHERE mr.message_id = m.id AND mr.user_id = $2
         )`,
      [chatId, userId]
    );

    return parseInt(result.rows[0].count);
  }

  static async search(chatId, query, limit = 50) {
    const result = await pool.query(
      `SELECT m.*,
              json_build_object(
                'id', u.id,
                'username', u.username,
                'display_name', u.display_name,
                'avatar_url', u.avatar_url
              ) as sender
       FROM messages m
       LEFT JOIN users u ON m.sender_id = u.id
       WHERE m.chat_id = $1 
         AND m.content ILIKE $2
         AND m.is_deleted = false
       ORDER BY m.created_at DESC
       LIMIT $3`,
      [chatId, `%${query}%`, limit]
    );

    return result.rows;
  }
}
