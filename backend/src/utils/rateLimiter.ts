import { redisConnection } from '../infrastructure/redis';
import { logger } from '../config/logger';

export interface RateLimitResult {
  allowed: boolean;
  currentCount: number;
  limit: number;
  resetInSeconds: number;
}

export class RedisRateLimiter {
  /**
   * Atomically checks and increments hourly rate limit for a sender in Redis.
   * Redis Key format: rate_limit:sender:{senderId}:{YYYY-MM-DD-HH}
   */
  static async checkAndIncrement(senderId: string, limit: number): Promise<RateLimitResult> {
    const now = new Date();
    // Key formatted per hourly bucket
    const currentHourStr = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}-${String(now.getUTCHours()).padStart(2, '0')}`;
    const redisKey = `rate_limit:sender:${senderId}:${currentHourStr}`;

    // Calculate remaining seconds until current hour finishes
    const secondsPassedInHour = now.getUTCMinutes() * 60 + now.getUTCSeconds();
    const resetInSeconds = Math.max(1, 3600 - secondsPassedInHour);

    // Atomic INCR
    const currentCount = await redisConnection.incr(redisKey);

    if (currentCount === 1) {
      // Set TTL to expire key automatically after current hour
      await redisConnection.expire(redisKey, resetInSeconds + 10);
    }

    if (currentCount > limit) {
      logger.warn(
        { senderId, currentCount, limit, resetInSeconds },
        '⚠️ Sender hourly rate limit reached in Redis'
      );
      return {
        allowed: false,
        currentCount,
        limit,
        resetInSeconds,
      };
    }

    return {
      allowed: true,
      currentCount,
      limit,
      resetInSeconds,
    };
  }
}
