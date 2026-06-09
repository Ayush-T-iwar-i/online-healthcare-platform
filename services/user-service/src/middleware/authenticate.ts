import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export type UserRole = 'SUPER_ADMIN' | 'HOSPITAL_ADMIN' | 'DOCTOR' | 'NURSE_STAFF' | 'PATIENT' | 'PHARMACIST' | 'INSURANCE_AGENT' | 'AMBULANCE_DRIVER';

export interface JwtPayload {
  userId: string;
  role: UserRole;
  hospitalId?: string;
  type: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ success: false, error: { code: 'AUTH_NO_TOKEN', message: 'Authorization header missing', timestamp: new Date().toISOString() } });
    return;
  }
  try {
    const token = authHeader.split(' ')[1];
    const payload = jwt.verify(token, env.JWT_PUBLIC_KEY) as JwtPayload;
    req.user = payload;
    next();
  } catch {
    res.status(401).json({ success: false, error: { code: 'AUTH_INVALID_TOKEN', message: 'Invalid or expired token', timestamp: new Date().toISOString() } });
  }
};

export const authorize = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ success: false, error: { code: 'AUTH_INSUFFICIENT_PERMISSIONS', message: `Required roles: ${roles.join(', ')}`, timestamp: new Date().toISOString() } });
      return;
    }
    next();
  };
};