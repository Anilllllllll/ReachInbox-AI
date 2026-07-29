import Redis from 'ioredis';
import { env } from '../config/env';
import { logger } from '../config/logger';

export const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: false,
};

export const redisConnection = new Redis(redisConfig);

redisConnection.on('connect', () => {
  logger.info('✅ Connected to Redis successfully');
});

redisConnection.on('error', (err) => {
  logger.error({ err }, '❌ Redis Connection Error');
});
