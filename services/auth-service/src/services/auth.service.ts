import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { env } from '../config/env';
import { redisSet, redisGet, redisDel, redisIncr } from '../config/redis';
import { query } from '../config/database';
import { generateOtp, hashOtp, verifyOtp } from '../utils/otp.util';
import { logger } from '../utils/logger';
import { User, TokenPair, AccessTokenPayload, OtpVerifyResponse } from '../models/user.model';

const OTP_KEY = (phone: string) => `otp:${phone}`;
const OTP_ATTEMPTS_KEY = (phone: string) => `otp_attempts:${phone}`;
const SESSION_KEY = (userId: string, deviceId: string) => `session:${userId}:${deviceId}`;

export class AuthService {

  async sendOtp(phone: string): Promise<{ message: string }> {
    const attempts = await redisIncr(OTP_ATTEMPTS_KEY(phone), 3600);
    if (attempts > Number(env.OTP_MAX_ATTEMPTS)) {
      throw { code: 'OTP_LIMIT_EXCEEDED', message: 'Too many OTP requests. Try again in 1 hour.', status: 429 };
    }
    const otp = generateOtp();
    const hash = hashOtp(otp, phone);
    await redisSet(OTP_KEY(phone), hash, Number(env.OTP_EXPIRY_SECONDS));

    if (env.NODE_ENV === 'development') {
      logger.info(`📱 DEV OTP for ${phone}: ${otp}`);
    }
    return { message: 'OTP sent successfully' };
  }

  async verifyOtpAndLogin(phone: string, inputOtp: string, deviceId?: string): Promise<OtpVerifyResponse> {
    const storedHash = await redisGet(OTP_KEY(phone));
    if (!storedHash) {
      throw { code: 'OTP_EXPIRED', message: 'OTP expired. Request a new one.', status: 400 };
    }
    const isValid = verifyOtp(inputOtp, phone, storedHash);
    if (!isValid) {
      throw { code: 'OTP_INVALID', message: 'Invalid OTP.', status: 400 };
    }
    await redisDel(OTP_KEY(phone));
    await redisDel(OTP_ATTEMPTS_KEY(phone));

    const existingUser = await this.findUserByPhone(phone);
    let user: User;
    let isNewUser = false;

    if (!existingUser) {
      user = await this.createUser(phone);
      isNewUser = true;
    } else {
      user = existingUser;
      await query('UPDATE users SET last_login_at = NOW() WHERE user_id = $1', [user.user_id]);
    }

    const resolvedDeviceId = deviceId || uuidv4();
    const tokens = await this.issueTokens(user, resolvedDeviceId);
    await redisSet(
      SESSION_KEY(user.user_id, resolvedDeviceId),
      JSON.stringify({ userId: user.user_id, role: user.role }),
      30 * 24 * 60 * 60
    );

    const { password_hash, ...safeUser } = user;
    return { isNewUser, tokens, user: safeUser };
  }

  async issueTokens(user: User, deviceId: string): Promise<TokenPair> {
    const accessPayload: AccessTokenPayload = {
      userId: user.user_id,
      role: user.role,
      hospitalId: user.hospital_id,
      type: 'access',
    };
    const accessToken = jwt.sign(accessPayload, env.JWT_ACCESS_SECRET, {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    } as jwt.SignOptions);

    const refreshTokenValue = uuidv4() + uuidv4();
    const refreshHash = crypto.createHash('sha256').update(refreshTokenValue).digest('hex');
    await redisSet(`refresh_token:${refreshHash}`, JSON.stringify({ userId: user.user_id, deviceId }), 30 * 24 * 60 * 60);

    return { accessToken, refreshToken: refreshTokenValue, expiresIn: 15 * 60 };
  }

  async revokeSession(userId: string, deviceId: string): Promise<void> {
    await redisDel(SESSION_KEY(userId, deviceId));
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    try {
      return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
    } catch (err: unknown) {
      const error = err as Error;
      if (error.name === 'TokenExpiredError') {
        throw { code: 'AUTH_TOKEN_EXPIRED', message: 'Token expired', status: 401 };
      }
      throw { code: 'AUTH_INVALID_TOKEN', message: 'Invalid token', status: 401 };
    }
  }

  private async findUserByPhone(phone: string): Promise<User | null> {
    const result = await query('SELECT * FROM users WHERE phone = $1 AND is_active = true', [phone]);
    return result.rows[0] || null;
  }

  private async createUser(phone: string): Promise<User> {
    const result = await query(
      `INSERT INTO users (phone, role, is_active, is_phone_verified) VALUES ($1, 'PATIENT', true, true) RETURNING *`,
      [phone]
    );
    return result.rows[0];
  }
}

export const authService = new AuthService();