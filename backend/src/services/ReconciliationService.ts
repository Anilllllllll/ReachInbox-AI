import { ScheduledEmailRepository } from '../repositories/ScheduledEmailRepository';
import { emailQueue, EmailJobData } from '../infrastructure/queue';
import { logger } from '../config/logger';

export class ReconciliationService {
  private scheduledEmailRepository = new ScheduledEmailRepository();

  /**
   * On Server Startup:
   * Query database for pending/rescheduled jobs.
   * Verify if BullMQ job exists in Redis. Recreate if missing.
   */
  async reconcilePendingEmails(): Promise<{ reconciledCount: number }> {
    logger.info('🔄 Starting Startup Reconciliation Service...');

    try {
      const pendingEmails = await this.scheduledEmailRepository.findPendingForReconciliation();

      if (pendingEmails.length === 0) {
        logger.info('✅ Startup Reconciliation complete: 0 pending emails to reconcile.');
        return { reconciledCount: 0 };
      }

      let reconciledCount = 0;
      const now = Date.now();

      for (const email of pendingEmails) {
        let jobExists = false;

        if (email.bullJobId) {
          const existingJob = await emailQueue.getJob(email.bullJobId);
          if (existingJob) {
            jobExists = true;
          }
        }

        if (!jobExists) {
          logger.info(
            { emailId: email.id, recipient: email.recipientEmail },
            '⚠️ Missing BullMQ job detected for pending email. Recreating job...'
          );

          const scheduledTimeMs = new Date(email.scheduledFor).getTime();
          const delay = Math.max(0, scheduledTimeMs - now);

          const jobData: EmailJobData = {
            scheduledEmailId: email.id,
            campaignId: email.campaignId,
            senderId: email.campaign.senderId,
            recipientEmail: email.recipientEmail,
            recipientName: email.recipientName || undefined,
            subject: email.campaign.subject,
            body: email.campaign.body,
            scheduledFor: email.scheduledFor.toISOString(),
            idempotencyKey: email.idempotencyKey,
          };

          const newJob = await emailQueue.add(`email-${email.id}`, jobData, {
            delay,
            jobId: `job-${email.id}-reconciled`,
          });

          if (newJob.id) {
            await this.scheduledEmailRepository.updateBullJobId(email.id, newJob.id);
          }

          reconciledCount++;
        }
      }

      logger.info(
        { totalPending: pendingEmails.length, reconciledCount },
        '✅ Startup Reconciliation finished successfully'
      );

      return { reconciledCount };
    } catch (err) {
      logger.error({ err }, '❌ Error during Startup Reconciliation');
      return { reconciledCount: 0 };
    }
  }
}
