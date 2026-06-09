import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { connectDatabase } from './config/database';
import { connectRedis } from './config/redis';
import { logger } from './utils/logger';
import authRoutes from './routes/auth.routes';

const app = express();

app.use(helmet());
app.use(cors({
  origin: env.NODE_ENV === 'production'
    ? ['https://healthapp.com']
    : true,
  credentials: true,
}));
app.use(express.json({ limit: '10kb' }));

const globalLimiter = rateLimit({ windowMs: 60 * 1000, max: 100 });
const authLimiter = rateLimit({ windowMs: 60 * 1000, max: 5 });

app.use(globalLimiter);

app.get('/health', (_, res) => {
  res.json({ status: 'ok', service: 'auth-service', timestamp: new Date().toISOString() });
});

app.use('/api/v1/auth', authLimiter, authRoutes);

app.use((_, res) => {
  res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Route not found', timestamp: new Date().toISOString() } });
});

const startServer = async () => {
  try {
    await connectDatabase();
    await connectRedis();
    const PORT = Number(env.PORT) || 3001;
    app.listen(PORT, () => {
      logger.info(`🚀 auth-service running on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start server', { error });
    process.exit(1);
  }
};

process.on('SIGTERM', () => process.exit(0));
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection', { reason });
  process.exit(1);
});

startServer();
export default app;