import { z } from 'zod';
import dotenv from 'dotenv';
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  PORT: z.string().default('3002'),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().min(1),
  // FIX: renamed from JWT_PUBLIC_KEY → JWT_ACCESS_SECRET to match auth-service signing key
  JWT_ACCESS_SECRET: z.string().min(32),
  AWS_REGION: z.string().default('ap-south-1'),
  AWS_S3_BUCKET_AVATARS: z.string().default('hp-dev-avatars'),
  MAX_PHOTO_SIZE_BYTES: z.string().default('5242880'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ Invalid env vars:', parsed.error.errors);
  process.exit(1);
}
export const env = parsed.data;