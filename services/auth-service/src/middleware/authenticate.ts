import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { AccessTokenPayload, UserRole } from '../models/user.model';

declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
    }
  }
}

export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ success: false, error: { code: 'AUTH_NO_TOKEN', message: 'Authorization header missing', timestamp: new Date().toISOString() } });
    return;
  }
  const token = authHeader.split(' ')[1];
  try {
    const payload = authService.verifyAccessToken(token);
    req.user = payload;
    next();
  } catch (err: unknown) {
    const error = err as { code?: string; message?: string; status?: number };
    res.status(error.status || 401).json({ success: false, error: { code: error.code || 'AUTH_INVALID_TOKEN', message: error.message || 'Invalid token', timestamp: new Date().toISOString() } });
  }
};

export const authorize = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, error: { code: 'AUTH_NO_TOKEN', message: 'Not authenticated', timestamp: new Date().toISOString() } });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ success: false, error: { code: 'AUTH_INSUFFICIENT_PERMISSIONS', message: `Required roles: ${roles.join(', ')}`, timestamp: new Date().toISOString() } });
      return;
    }
    next();
  };
};