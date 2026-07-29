import { Worker, Job } from 'bullmq';
import { EMAIL_QUEUE_NAME, EmailJobData, emailQueue } from '../infrastructure/queue';
import { redisConfig } from '../infrastructure/redis';
import { ScheduledEmailRepository } from '../repositories/ScheduledEmailRepository';
import { SenderRepository } from '../repositories/SenderRepository';
import { MailerService } from '../infrastructure/mailer';
import { RedisRateLimiter } from '../utils/rateLimiter';
import { EmailStatus } from '@prisma/client';
import { env } from '../config/env';
import { logger } from '../config/logger';

export class EmailWorker {
  private worker: Worker<EmailJobData> | null = null;
  private scheduledEmailRepository = new ScheduledEmailRepository();
  private senderRepository = new SenderRepository();
  private mailerService = new MailerService();

  start() {
    if (this.worker) return;

    this.worker = new Worker<EmailJobData>(
      EMAIL_QUEUE_NAME,
      async (job: Job<EmailJobData>) => {
        return this.processJob(job);
      },
      {
        connection: redisConfig,
        concurrency: env.WORKER_CONCURRENCY,
      }
    );

    this.worker.on('completed', (job) => {
      logger.info({ jobId: job.id, recipient: job.data.recipientEmail }, '🎉 BullMQ Job Completed');
    });

    this.worker.on('failed', (job, err) => {
      logger.error(
        { jobId: job?.id, recipient: job?.data.recipientEmail, err: err.message },
        '❌ BullMQ Job Failed'
      );
    });

    logger.info(`⚙️ BullMQ Email Worker started with concurrency: ${env.WORKER_CONCURRENCY}`);
  }

  private async processJob(job: Job<EmailJobData>) {
    const { scheduledEmailId, senderId, recipientEmail, subject, body } = job.data;

    logger.info({ scheduledEmailId, recipientEmail }, '🔄 Processing email job');

    // 1. DATABASE IS SINGLE SOURCE OF TRUTH - Check current status
    const emailRecord = await this.scheduledEmailRepository.findById(scheduledEmailId);
    if (!emailRecord) {
      logger.warn({ scheduledEmailId }, 'Email record not found in DB. Skipping job.');
      return;
    }

    if (emailRecord.status === EmailStatus.SENT) {
      logger.warn({ scheduledEmailId, recipientEmail }, 'Email already sent. Skipping duplicate (Idempotency Safeguard).');
      return;
    }

    // 2. Mark DB Status as PROCESSING
    await this.scheduledEmailRepository.updateStatus(scheduledEmailId, EmailStatus.PROCESSING);

    // 3. Check Hourly Rate Limit in Redis
    const sender = await this.senderRepository.findById(senderId);
    const hourlyLimit = sender?.hourlyLimit || env.DEFAULT_HOURLY_LIMIT;

    const rateLimit = await RedisRateLimiter.checkAndIncrement(senderId, hourlyLimit);

    if (!rateLimit.allowed) {
      const rescheduleDate = new Date(Date.now() + rateLimit.resetInSeconds * 1000);

      logger.warn(
        { scheduledEmailId, senderId, rescheduleDate },
        '⌛ Rate limit reached. Rescheduling job to next hour...'
      );

      // Update DB with RESCHEDULED status
      await this.scheduledEmailRepository.updateStatus(scheduledEmailId, EmailStatus.RESCHEDULED, {
        scheduledFor: rescheduleDate,
      });

      // Add rescheduled job to BullMQ with delay
      const newJob = await emailQueue.add(
        `email-${scheduledEmailId}`,
        { ...job.data, scheduledFor: rescheduleDate.toISOString() },
        {
          delay: rateLimit.resetInSeconds * 1000,
          jobId: `job-${scheduledEmailId}-rescheduled-${Date.now()}`,
        }
      );

      if (newJob.id) {
        await this.scheduledEmailRepository.updateBullJobId(scheduledEmailId, newJob.id);
      }

      return { status: 'RESCHEDULED', resetInSeconds: rateLimit.resetInSeconds };
    }

    // 4. Send Email via Mailer Service
    try {
      const mailResult = await this.mailerService.sendMail({
        to: recipientEmail,
        subject,
        html: body,
      });

      // 5. Update DB Status to SENT & Record Event
      await this.scheduledEmailRepository.updateStatus(scheduledEmailId, EmailStatus.SENT, {
        sentAt: new Date(),
      });

      await this.scheduledEmailRepository.recordSendEvent(
        scheduledEmailId,
        'SUCCESS',
        { messageId: mailResult.messageId, response: mailResult.response, previewUrl: mailResult.previewUrl }
      );

      return { status: 'SENT', messageId: mailResult.messageId };
    } catch (err: any) {
      const errorMessage = err.message || 'Unknown email sending error';

      logger.error({ scheduledEmailId, error: errorMessage }, '❌ Email sending failed');

      // Update DB Status to FAILED & Record Event
      await this.scheduledEmailRepository.updateStatus(scheduledEmailId, EmailStatus.FAILED, {
        failedAt: new Date(),
        errorMessage,
      });

      await this.scheduledEmailRepository.recordSendEvent(
        scheduledEmailId,
        'FAILED',
        undefined,
        errorMessage
      );

      throw err; // Re-throw to trigger BullMQ exponential backoff retry strategy
    }
  }

  async stop() {
    if (this.worker) {
      await this.worker.close();
      this.worker = null;
    }
  }
}
