import { ScheduledEmail, EmailStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export interface FindScheduledParams {
  userId: string;
  page?: number;
  limit?: number;
  status?: EmailStatus;
  search?: string;
}

export class ScheduledEmailRepository {
  async createMany(
    emails: {
      campaignId: string;
      recipientEmail: string;
      recipientName?: string;
      customFields?: Prisma.InputJsonValue;
      scheduledFor: Date;
      idempotencyKey: string;
    }[]
  ): Promise<Prisma.BatchPayload> {
    return prisma.scheduledEmail.createMany({
      data: emails,
      skipDuplicates: true,
    });
  }

  async findById(id: string): Promise<(ScheduledEmail & { campaign: { senderId: string; subject: string; body: string } }) | null> {
    return prisma.scheduledEmail.findUnique({
      where: { id },
      include: {
        campaign: {
          select: {
            senderId: true,
            subject: true,
            body: true,
          },
        },
      },
    });
  }

  async updateBullJobId(id: string, bullJobId: string): Promise<ScheduledEmail> {
    return prisma.scheduledEmail.update({
      where: { id },
      data: { bullJobId },
    });
  }

  async updateStatus(
    id: string,
    status: EmailStatus,
    extraData?: {
      sentAt?: Date;
      failedAt?: Date;
      errorMessage?: string;
      scheduledFor?: Date;
      bullJobId?: string;
    }
  ): Promise<ScheduledEmail> {
    return prisma.scheduledEmail.update({
      where: { id },
      data: {
        status,
        ...extraData,
      },
    });
  }

  async findScheduledEmails({ userId, page = 1, limit = 10, status, search }: FindScheduledParams) {
    const skip = (page - 1) * limit;

    const where: Prisma.ScheduledEmailWhereInput = {
      campaign: {
        userId,
      },
      ...(status ? { status } : { status: { in: [EmailStatus.PENDING, EmailStatus.RESCHEDULED, EmailStatus.PROCESSING] } }),
      ...(search
        ? {
            recipientEmail: {
              contains: search,
              mode: 'insensitive',
            },
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.scheduledEmail.count({ where }),
      prisma.scheduledEmail.findMany({
        where,
        skip,
        take: limit,
        orderBy: { scheduledFor: 'asc' },
        include: {
          campaign: {
            select: {
              title: true,
              subject: true,
            },
          },
        },
      }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findSentEmails({ userId, page = 1, limit = 10, search }: FindScheduledParams) {
    const skip = (page - 1) * limit;

    const where: Prisma.ScheduledEmailWhereInput = {
      campaign: {
        userId,
      },
      status: { in: [EmailStatus.SENT, EmailStatus.FAILED] },
      ...(search
        ? {
            recipientEmail: {
              contains: search,
              mode: 'insensitive',
            },
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.scheduledEmail.count({ where }),
      prisma.scheduledEmail.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          campaign: {
            select: {
              title: true,
              subject: true,
            },
          },
          sendEvents: {
            take: 1,
            orderBy: { timestamp: 'desc' },
          },
        },
      }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findPendingForReconciliation(): Promise<
    (ScheduledEmail & { campaign: { senderId: string; subject: string; body: string } })[]
  > {
    return prisma.scheduledEmail.findMany({
      where: {
        status: { in: [EmailStatus.PENDING, EmailStatus.RESCHEDULED] },
      },
      include: {
        campaign: {
          select: {
            senderId: true,
            subject: true,
            body: true,
          },
        },
      },
    });
  }

  async recordSendEvent(
    scheduledEmailId: string,
    status: string,
    response?: Prisma.InputJsonValue,
    error?: string
  ) {
    return prisma.sendEvent.create({
      data: {
        scheduledEmailId,
        status,
        response,
        error,
      },
    });
  }
}
