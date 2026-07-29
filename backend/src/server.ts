import app from './app';
import { env } from './config/env';
import { logger } from './config/logger';

const PORT = env.PORT;

const server = app.listen(PORT, () => {
  logger.info(`🚀 Server running on http://localhost:${PORT} in ${env.NODE_ENV} mode`);
});

process.on('unhandledRejection', (reason: Error) => {
  logger.error(reason, 'Unhandled Promise Rejection');
});

process.on('uncaughtException', (error: Error) => {
  logger.error(error, 'Uncaught Exception');
  process.exit(1);
});

export { server };
