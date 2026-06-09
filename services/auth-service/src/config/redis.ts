import { createClient } from 'redis';
import { env } from './env';
import { logger } from '../utils/logger';

const redisClient = createClient({
  url: env.REDIS_URL,
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 10) return new Error('Redis reconnect limit exceeded');
      return Math.min(retries * 100, 3000);
    },
  },
});

redisClient.on('error', (err) => logger.error('Redis error', { error: err.message }));
redisClient.on('connect', () => logger.info('✅ Redis connected'));

export const connectRedis = async (): Promise<void> => {
  await redisClient.connect();
};

export const redisSet = async (key: string, value: string, expirySeconds?: number) => {
  if (expirySeconds) {
    await redisClient.setEx(key, expirySeconds, value);
  } else {
    await redisClient.set(key, value);
  }
};

export const redisGet = async (key: string) => redisClient.get(key);
export const redisDel = async (key: string) => redisClient.del(key);
export const redisIncr = async (key: string, expirySeconds?: number) => {
  const count = await redisClient.incr(key);
  if (expirySeconds && count === 1) await redisClient.expire(key, expirySeconds);
  return count;
};

export default redisClient;