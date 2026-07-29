import { Request, Response, NextFunction } from 'express';
import { ScheduleService } from '../services/ScheduleService';
import { z } from 'zod';
import { AppError } from '../utils/AppError';

const recipientSchema = z.object({
  email: z.string().email('Invalid email address format'),
  name: z.string().optional(),
  customFields: z.record(z.unknown()).optional(),
});

const scheduleSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  subject: z.string().min(1, 'Subject is required'),
  body: z.string().min(1, 'Email body is required'),
  recipients: z.array(recipientSchema).min(1, 'At least one recipient is required'),
  startTime: z.string().min(1, 'Start time is required'),
  delayBetweenEmails: z.number().min(0, 'Delay cannot be negative').default(2),
});

export class ScheduleController {
  private scheduleService = new ScheduleService();

  schedule = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError('Unauthorized', 401);
      }

      const body = scheduleSchema.parse(req.body);
      const result = await this.scheduleService.scheduleCampaign({
        userId: req.user.userId,
        ...body,
      });

      res.status(201).json({
        success: true,
        message: 'Campaign scheduled successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  getScheduled = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError('Unauthorized', 401);
      }

      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
      const search = req.query.search as string | undefined;

      const result = await this.scheduleService.getScheduledEmails({
        userId: req.user.userId,
        page,
        limit,
        search,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  getSent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError('Unauthorized', 401);
      }

      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
      const search = req.query.search as string | undefined;

      const result = await this.scheduleService.getSentEmails({
        userId: req.user.userId,
        page,
        limit,
        search,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}
