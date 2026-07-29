export interface User {
  id: string;
  googleId: string;
  email: string;
  name: string;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Sender {
  id: string;
  userId: string;
  email: string;
  name: string;
  hourlyLimit: number;
}

export interface ScheduledEmailItem {
  id: string;
  campaignId: string;
  recipientEmail: string;
  recipientName?: string;
  status: 'PENDING' | 'PROCESSING' | 'SENT' | 'FAILED' | 'RESCHEDULED';
  scheduledFor: string;
  sentAt?: string;
  failedAt?: string;
  errorMessage?: string;
  retryCount: number;
  campaign: {
    title: string;
    subject: string;
  };
}

export interface SentEmailItem extends ScheduledEmailItem {
  sendEvents?: {
    status: string;
    response?: any;
    error?: string;
    timestamp: string;
  }[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
