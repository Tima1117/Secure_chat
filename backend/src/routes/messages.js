import express from 'express';
import { messageController } from '../controllers/messageController.js';
import { authenticateToken } from '../middleware/auth.js';
import { uploadSingle } from '../middleware/upload.js';
import { validateRequest, schemas } from '../middleware/validation.js';

const router = express.Router();

router.post('/', authenticateToken, uploadSingle, validateRequest(schemas.sendMessage), messageController.sendMessage);
router.get('/chat/:chatId', authenticateToken, messageController.getMessages);
router.put('/:messageId', authenticateToken, messageController.editMessage);
router.delete('/:messageId', authenticateToken, messageController.deleteMessage);
router.post('/:messageId/read', authenticateToken, messageController.markAsRead);
router.get('/chat/:chatId/search', authenticateToken, messageController.searchMessages);
router.post('/:messageId/forward', authenticateToken, messageController.forwardMessage);
router.get('/:messageId/file', authenticateToken, messageController.getFileUrl);

export default router;
