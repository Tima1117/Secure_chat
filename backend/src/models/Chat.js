import pool from '../config/database.js';

export class Chat {
  static async create({ type, name, description, createdBy, memberIds }) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Create chat
      const chatResult = await client.query(
        `INSERT INTO chats (type, name, description, created_by)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [type, name, description, createdBy]
      );

      const chat = chatResult.rows[0];

      // Add members
      const memberPromises = memberIds.map(memberId =>
        client.query(
          `INSERT INTO chat_members (chat_id, user_id, role)
           VALUES ($1, $2, $3)`,
          [chat.id, memberId, memberId === createdBy ? 'admin' : 'member']
        )
      );

      await Promise.all(memberPromises);

      await client.query('COMMIT');
      return chat;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async findById(id) {
    const result = await pool.query(
      `SELECT c.*, 
              json_agg(
                json_build_object(
                  'id', u.id,
                  'username', u.username,
                  'display_name', u.display_name,
                  'avatar_url', u.avatar_url,
                  'role', cm.role
                )
              ) as members
       FROM chats c
       LEFT JOIN chat_members cm ON c.id = cm.chat_id
       LEFT JOIN users u ON cm.user_id = u.id
       WHERE c.id = $1
       GROUP BY c.id`,
      [id]
    );

    return result.rows[0];
  }

  static async findByUserId(userId) {
    // First get all chats for user
    const chatsResult = await pool.query(
      `SELECT c.id, c.type, c.name, c.description, c.avatar_url, c.created_by, c.created_at, c.updated_at
       FROM chats c
       JOIN chat_members cm ON c.id = cm.chat_id
       WHERE cm.user_id = $1
       ORDER BY c.updated_at DESC`,
      [userId]
    );

    // Then get members and last message for each chat
    const chats = await Promise.all(
      chatsResult.rows.map(async (chat) => {
        // Get members
        const membersResult = await pool.query(
          `SELECT u.id, u.username, u.display_name, u.avatar_url, u.is_online, cm.role
           FROM chat_members cm
           JOIN users u ON cm.user_id = u.id
           WHERE cm.chat_id = $1`,
          [chat.id]
        );

        // Get last message
        const lastMessageResult = await pool.query(
          `SELECT m.content, m.type, m.created_at, u.display_name as sender_name
           FROM messages m
           LEFT JOIN users u ON m.sender_id = u.id
           WHERE m.chat_id = $1 AND m.is_deleted = false
           ORDER BY m.created_at DESC
           LIMIT 1`,
          [chat.id]
        );

        return {
          ...chat,
          members: membersResult.rows,
          last_message: lastMessageResult.rows[0] || null,
        };
      })
    );

    return chats;
  }

  static async findPrivateChat(user1Id, user2Id) {
    const result = await pool.query(
      `SELECT c.* FROM chats c
       JOIN chat_members cm1 ON c.id = cm1.chat_id
       JOIN chat_members cm2 ON c.id = cm2.chat_id
       WHERE c.type = 'private'
         AND cm1.user_id = $1
         AND cm2.user_id = $2`,
      [user1Id, user2Id]
    );

    return result.rows[0];
  }

  static async isMember(chatId, userId) {
    const result = await pool.query(
      `SELECT EXISTS(
        SELECT 1 FROM chat_members
        WHERE chat_id = $1 AND user_id = $2
      )`,
      [chatId, userId]
    );

    return result.rows[0].exists;
  }

  static async addMember(chatId, userId, role = 'member') {
    await pool.query(
      `INSERT INTO chat_members (chat_id, user_id, role)
       VALUES ($1, $2, $3)
       ON CONFLICT (chat_id, user_id) DO NOTHING`,
      [chatId, userId, role]
    );
  }

  static async removeMember(chatId, userId) {
    await pool.query(
      `DELETE FROM chat_members WHERE chat_id = $1 AND user_id = $2`,
      [chatId, userId]
    );
  }

  static async updateMemberRole(chatId, userId, role) {
    await pool.query(
      `UPDATE chat_members SET role = $1 WHERE chat_id = $2 AND user_id = $3`,
      [role, chatId, userId]
    );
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
      return await Chat.findById(id);
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const result = await pool.query(
      `UPDATE chats SET ${fields.join(', ')}
       WHERE id = $${paramCount}
       RETURNING *`,
      values
    );

    return result.rows[0];
  }

  static async delete(id) {
    await pool.query('DELETE FROM chats WHERE id = $1', [id]);
  }
}
