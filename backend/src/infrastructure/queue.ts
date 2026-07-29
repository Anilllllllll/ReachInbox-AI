import { Queue } from 'bullmq';
import { redisConfig } from './redis';
import { logger } from '../config/logger';

export interface EmailJobData {
  scheduledEmailId: string;
  campaignId: string;
  senderId: string;
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  body: string;
  scheduledFor: string;
  idempotencyKey: string;
}

export const EMAIL_QUEUE_NAME = 'email-dispatch-queue';

export const emailQueue = new Queue<EmailJobData>(EMAIL_QUEUE_NAME, {
  connection: redisConfig,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000, // Initial backoff 5 seconds
    },
    removeOnComplete: {
      age: 24 * 3600, // Keep completed jobs for 24 hours
      count: 1000,
    },
    removeOnFail: {
      age: 7 * 24 * 3600, // Keep failed jobs for 7 days
    },
  },
});

logger.info(`📋 BullMQ Email Queue '${EMAIL_QUEUE_NAME}' initialized`);
