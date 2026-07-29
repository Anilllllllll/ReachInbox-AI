import app from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { EmailWorker } from './workers/emailWorker';
import { ReconciliationService } from './services/ReconciliationService';

const PORT = env.PORT;

const emailWorker = new EmailWorker();
const reconciliationService = new ReconciliationService();

const server = app.listen(PORT, async () => {
  logger.info(`🚀 Server running on http://localhost:${PORT} in ${env.NODE_ENV} mode`);

  // Start BullMQ Worker
  emailWorker.start();

  // Trigger Startup Reconciliation for Server Crash Recovery
  await reconciliationService.reconcilePendingEmails();
});

process.on('unhandledRejection', (reason: Error) => {
  logger.error(reason, 'Unhandled Promise Rejection');
});

process.on('uncaughtException', (error: Error) => {
  logger.error(error, 'Uncaught Exception');
  process.exit(1);
});

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received. Shutting down worker & server...');
  await emailWorker.stop();
  server.close(() => {
    logger.info('HTTP Server closed');
  });
});

export { server };
