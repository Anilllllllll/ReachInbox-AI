import { Router } from 'express';
import { ScheduleController } from '../controllers/ScheduleController';
import { authenticate } from '../middlewares/authMiddleware';

const router = Router();
const scheduleController = new ScheduleController();

router.post('/', authenticate, scheduleController.schedule);

export default router;
