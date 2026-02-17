import express from 'express';
import { authController } from '../controllers/authController.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateRequest, schemas } from '../middleware/validation.js';

const router = express.Router();

router.post('/register', validateRequest(schemas.register), authController.register);
router.post('/login', validateRequest(schemas.login), authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.post('/send-code', authController.sendVerificationCode);
router.post('/verify-code', validateRequest(schemas.verifyCode), authController.verifyCode);
router.get('/me', authenticateToken, authController.me);

export default router;
