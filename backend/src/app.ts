import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { errorHandler } from './middlewares/errorHandler';

import authRoutes from './routes/authRoutes';
import scheduleRoutes from './routes/scheduleRoutes';
import emailRoutes from './routes/emailRoutes';
import { emailQueue } from './infrastructure/queue';

const app = express();

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Routes
app.use('/auth', authRoutes);
app.use('/schedule', scheduleRoutes);
app.use('/emails', emailRoutes);

// Base & Queue Health endpoint
app.get('/health', async (_req, res) => {
  try {
    const jobCounts = await emailQueue.getJobCounts('active', 'completed', 'failed', 'delayed', 'waiting');

    res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      queue: {
        name: emailQueue.name,
        counts: jobCounts,
      },
    });
  } catch (err: any) {
    res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      queueError: err.message,
    });
  }
});

app.use(errorHandler);

export default app;
