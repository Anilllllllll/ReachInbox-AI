import { Campaign, CampaignStatus } from '@prisma/client';
import { prisma } from '../config/prisma';

export class CampaignRepository {
  async create(data: {
    userId: string;
    senderId: string;
    title: string;
    subject: string;
    body: string;
    startTime: Date;
    delayBetweenEmails: number;
  }): Promise<Campaign> {
    return prisma.campaign.create({
      data: {
        ...data,
        status: CampaignStatus.SCHEDULED,
      },
    });
  }

  async findById(id: string): Promise<Campaign | null> {
    return prisma.campaign.findUnique({
      where: { id },
      include: {
        sender: true,
      },
    });
  }

  async updateStatus(id: string, status: CampaignStatus): Promise<Campaign> {
    return prisma.campaign.update({
      where: { id },
      data: { status },
    });
  }
}
