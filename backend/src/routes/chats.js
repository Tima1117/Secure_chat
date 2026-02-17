import express from 'express';
import { chatController } from '../controllers/chatController.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateRequest, schemas } from '../middleware/validation.js';

const router = express.Router();

router.post('/', authenticateToken, validateRequest(schemas.createChat), chatController.createChat);
router.get('/', authenticateToken, chatController.getUserChats);
router.get('/:chatId', authenticateToken, chatController.getChat);
router.put('/:chatId', authenticateToken, chatController.updateChat);
router.post('/:chatId/members', authenticateToken, chatController.addMember);
router.delete('/:chatId/members/:userId', authenticateToken, chatController.removeMember);
router.post('/:chatId/leave', authenticateToken, chatController.leaveChat);
router.delete('/:chatId', authenticateToken, chatController.deleteChat);

export default router;
