import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';
import { authenticate } from '../middlewares/authMiddleware';

const router = Router();
const authController = new AuthController();

router.post('/google', authController.googleLogin);
router.get('/me', authenticate, authController.me);
router.post('/logout', authController.logout);

export default router;
