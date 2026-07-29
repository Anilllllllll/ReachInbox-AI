import { Sender } from '@prisma/client';
import { prisma } from '../config/prisma';

export class SenderRepository {
  async findByUserId(userId: string): Promise<Sender[]> {
    return prisma.sender.findMany({
      where: { userId },
    });
  }

  async findFirstByUserId(userId: string): Promise<Sender | null> {
    return prisma.sender.findFirst({
      where: { userId },
    });
  }

  async findById(id: string): Promise<Sender | null> {
    return prisma.sender.findUnique({
      where: { id },
    });
  }

  async create(data: {
    userId: string;
    email: string;
    name: string;
    smtpHost: string;
    smtpPort: number;
    smtpUser: string;
    smtpPass: string;
    hourlyLimit?: number;
  }): Promise<Sender> {
    return prisma.sender.create({
      data,
    });
  }
}
