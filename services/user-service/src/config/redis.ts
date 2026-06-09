import { createClient } from 'redis';
import { env } from './env';
import { logger } from '../utils/logger';

const redisClient = createClient({ url: env.REDIS_URL });
redisClient.on('error', (err) => logger.error('Redis error', { error: err.message }));
redisClient.on('connect', () => logger.info('✅ Redis connected'));

export const connectRedis = async () => redisClient.connect();
export const redisGet = async (key: string) => redisClient.get(key);
export const redisSet = async (key: string, value: string, ttl?: number) => {
  if (ttl) await redisClient.setEx(key, ttl, value);
  else await redisClient.set(key, value);
};
export const redisDel = async (key: string) => redisClient.del(key);
export default redisClient;