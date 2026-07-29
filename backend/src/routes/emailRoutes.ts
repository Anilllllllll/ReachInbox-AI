import { Router } from 'express';
import { ScheduleController } from '../controllers/ScheduleController';
import { authenticate } from '../middlewares/authMiddleware';

const router = Router();
const scheduleController = new ScheduleController();

router.get('/scheduled', authenticate, scheduleController.getScheduled);
router.get('/sent', authenticate, scheduleController.getSent);

export default router;
