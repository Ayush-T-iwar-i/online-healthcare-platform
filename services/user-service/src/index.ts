import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env';
import { connectDatabase } from './config/database';
import { connectRedis } from './config/redis';
import { logger } from './utils/logger';
import userRoutes from './routes/user.routes';

const app = express();
app.use(helmet());
app.use(cors({ origin: env.NODE_ENV === 'production' ? ['https://healthapp.com'] : true, credentials: true }));
app.use(express.json({ limit: '10kb' }));

app.get('/health', (_, res) => res.json({ status: 'ok', service: 'user-service', timestamp: new Date().toISOString() }));
app.use('/api/v1', userRoutes);
app.use((_, res) => res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Route not found', timestamp: new Date().toISOString() } }));

const startServer = async () => {
  try {
    await connectDatabase();
    await connectRedis();
    const PORT = Number(env.PORT) || 3002;
    app.listen(PORT, () => logger.info(`🚀 user-service running on port ${PORT}`));
  } catch (error) {
    logger.error('Failed to start user-service', { error });
    process.exit(1);
  }
};

process.on('SIGTERM', () => process.exit(0));
process.on('unhandledRejection', (reason) => { logger.error('Unhandled rejection', { reason }); process.exit(1); });
startServer();
export default app;