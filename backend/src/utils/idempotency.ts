import crypto from 'crypto';

/**
 * Generates a deterministic SHA-256 idempotency key for an email schedule item.
 * Ensures identical parameters always produce the exact same key.
 */
export const generateIdempotencyKey = (
  campaignId: string,
  recipientEmail: string,
  scheduledFor: Date
): string => {
  const normalizedEmail = recipientEmail.trim().toLowerCase();
  const timestampIso = scheduledFor.toISOString();
  const rawInput = `${campaignId}:${normalizedEmail}:${timestampIso}`;
  return crypto.createHash('sha256').update(rawInput).digest('hex');
};
