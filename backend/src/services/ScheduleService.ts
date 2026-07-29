import { ScheduledEmailRepository } from '../repositories/ScheduledEmailRepository';
import { SenderRepository } from '../repositories/SenderRepository';
import { emailQueue, EmailJobData } from '../infrastructure/queue';
import { generateIdempotencyKey } from '../utils/idempotency';
import { AppError } from '../utils/AppError';
import { logger } from '../config/logger';
import { prisma } from '../config/prisma';

export interface ScheduleRecipientInput {
  email: string;
  name?: string;
  customFields?: Record<string, unknown>;
}

export interface CreateScheduleInput {
  userId: string;
  title: string;
  subject: string;
  body: string;
  recipients: ScheduleRecipientInput[];
  startTime: string; // ISO string or datetime string
  delayBetweenEmails: number; // Seconds
}

export class ScheduleService {
  private scheduledEmailRepository = new ScheduledEmailRepository();
  private senderRepository = new SenderRepository();

  async scheduleCampaign(input: CreateScheduleInput) {
    if (!input.recipients || input.recipients.length === 0) {
      throw new AppError('At least one recipient is required', 400);
    }

    const sender = await this.senderRepository.findFirstByUserId(input.userId);
    if (!sender) {
      throw new AppError('Sender profile not found. Please setup a sender first.', 400);
    }

    const startDateTime = new Date(input.startTime);
    if (isNaN(startDateTime.getTime())) {
      throw new AppError('Invalid start time format', 400);
    }

    const delayMs = Math.max(0, input.delayBetweenEmails) * 1000;

    // Execute in Prisma Transaction (Database is Single Source of Truth)
    const result = await prisma.$transaction(async (tx) => {
      // 1. Create Campaign
      const campaign = await tx.campaign.create({
        data: {
          userId: input.userId,
          senderId: sender.id,
          title: input.title,
          subject: input.subject,
          body: input.body,
          startTime: startDateTime,
          delayBetweenEmails: input.delayBetweenEmails,
        },
      });

      // 2. Prepare Scheduled Emails with staggered times & idempotency keys
      const scheduledItems = input.recipients.map((recipient, index) => {
        const scheduledTime = new Date(startDateTime.getTime() + index * delayMs);
        const idempotencyKey = generateIdempotencyKey(campaign.id, recipient.email, scheduledTime);

        return {
          campaignId: campaign.id,
          recipientEmail: recipient.email.trim().toLowerCase(),
          recipientName: recipient.name,
          customFields: recipient.customFields as any,
          scheduledFor: scheduledTime,
          idempotencyKey,
        };
      });

      // 3. Batch insert into database
      await tx.scheduledEmail.createMany({
        data: scheduledItems,
        skipDuplicates: true,
      });

      // 4. Fetch back created records to get IDs
      const createdEmails = await tx.scheduledEmail.findMany({
        where: { campaignId: campaign.id },
      });

      return { campaign, createdEmails, sender };
    });

    // 5. Enqueue Jobs in BullMQ (BullMQ is ONLY the execution engine)
    const now = Date.now();

    for (const emailRecord of result.createdEmails) {
      const scheduledTimeMs = new Date(emailRecord.scheduledFor).getTime();
      const delay = Math.max(0, scheduledTimeMs - now);

      const jobData: EmailJobData = {
        scheduledEmailId: emailRecord.id,
        campaignId: result.campaign.id,
        senderId: result.sender.id,
        recipientEmail: emailRecord.recipientEmail,
        recipientName: emailRecord.recipientName || undefined,
        subject: result.campaign.subject,
        body: result.campaign.body,
        scheduledFor: emailRecord.scheduledFor.toISOString(),
        idempotencyKey: emailRecord.idempotencyKey,
      };

      const job = await emailQueue.add(`email-${emailRecord.id}`, jobData, {
        delay,
        jobId: `job-${emailRecord.id}`, // Unique job ID tied to email ID
      });

      if (job.id) {
        await this.scheduledEmailRepository.updateBullJobId(emailRecord.id, job.id);
      }
    }

    logger.info(
      { campaignId: result.campaign.id, totalEmails: result.createdEmails.length },
      '🚀 Campaign emails scheduled and enqueued in BullMQ'
    );

    return {
      campaign: result.campaign,
      totalScheduled: result.createdEmails.length,
    };
  }

  async getScheduledEmails(params: { userId: string; page?: number; limit?: number; search?: string }) {
    return this.scheduledEmailRepository.findScheduledEmails(params);
  }

  async getSentEmails(params: { userId: string; page?: number; limit?: number; search?: string }) {
    return this.scheduledEmailRepository.findSentEmails(params);
  }
}
