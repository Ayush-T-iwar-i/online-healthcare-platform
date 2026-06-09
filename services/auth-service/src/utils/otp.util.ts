import crypto from 'crypto';
import { env } from '../config/env';

export const generateOtp = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const hashOtp = (otp: string, phone: string): string => {
  return crypto
    .createHash('sha256')
    .update(`${otp}:${phone}:${env.OTP_SECRET_SALT}`)
    .digest('hex');
};

export const verifyOtp = (inputOtp: string, phone: string, storedHash: string): boolean => {
  const inputHash = hashOtp(inputOtp, phone);
  return crypto.timingSafeEqual(
    Buffer.from(inputHash, 'hex'),
    Buffer.from(storedHash, 'hex')
  );
};