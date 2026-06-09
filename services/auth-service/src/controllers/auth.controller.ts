import { Request, Response } from 'express';
import { z } from 'zod';
import { authService } from '../services/auth.service';

const sendOtpSchema = z.object({
  phone: z.string().regex(/^\+91[6-9]\d{9}$/, 'Invalid Indian phone number'),
});

const verifyOtpSchema = z.object({
  phone: z.string().regex(/^\+91[6-9]\d{9}$/),
  otp: z.string().length(6).regex(/^\d{6}$/),
  deviceId: z.string().optional(),
});

export const sendOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = sendOtpSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid phone number', details: parsed.error.errors, timestamp: new Date().toISOString() } });
      return;
    }
    const result = await authService.sendOtp(parsed.data.phone);
    res.status(200).json({ success: true, data: result });
  } catch (err: unknown) {
    handleError(err, res);
  }
};

export const verifyOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = verifyOtpSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid data', details: parsed.error.errors, timestamp: new Date().toISOString() } });
      return;
    }
    const result = await authService.verifyOtpAndLogin(parsed.data.phone, parsed.data.otp, parsed.data.deviceId);
    res.status(200).json({ success: true, data: result });
  } catch (err: unknown) {
    handleError(err, res);
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    // Clear session from Redis so the token is truly invalidated
    const userId = req.user!.userId;
    const deviceId = req.headers['x-device-id'] as string | undefined;
    if (deviceId) {
      await authService.revokeSession(userId, deviceId);
    }
    res.status(200).json({ success: true, data: { message: 'Logged out successfully' } });
  } catch (err: unknown) {
    handleError(err, res);
  }
};

const handleError = (err: unknown, res: Response): void => {
  const error = err as { code?: string; message?: string; status?: number };
  if (error.code && error.status) {
    res.status(error.status).json({ success: false, error: { code: error.code, message: error.message, timestamp: new Date().toISOString() } });
    return;
  }
  res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Something went wrong', timestamp: new Date().toISOString() } });
};