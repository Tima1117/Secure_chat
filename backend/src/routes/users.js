import express from 'express';
import { userController } from '../controllers/userController.js';
import { authenticateToken } from '../middleware/auth.js';
import { uploadSingle } from '../middleware/upload.js';
import { validateRequest, schemas } from '../middleware/validation.js';

const router = express.Router();

router.get('/search', authenticateToken, userController.searchUsers);
router.get('/:userId', authenticateToken, userController.getProfile);
router.put('/profile', authenticateToken, validateRequest(schemas.updateProfile), userController.updateProfile);
router.post('/avatar', authenticateToken, uploadSingle, userController.uploadAvatar);
router.get('/:userId/public-key', authenticateToken, userController.getPublicKey);
router.put('/public-key', authenticateToken, userController.updatePublicKey);

export default router;
