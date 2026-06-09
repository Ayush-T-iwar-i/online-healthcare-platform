export type UserRole =
  | 'SUPER_ADMIN' | 'HOSPITAL_ADMIN' | 'DOCTOR'
  | 'NURSE_STAFF' | 'PATIENT' | 'PHARMACIST'
  | 'INSURANCE_AGENT' | 'AMBULANCE_DRIVER';

export interface User {
  user_id: string;
  phone: string;
  email?: string;
  password_hash?: string;
  role: UserRole;
  hospital_id?: string;
  is_active: boolean;
  is_phone_verified: boolean;
  last_login_at?: Date;
  failed_login_count: number;
  created_at: Date;
  updated_at: Date;
}

export interface AccessTokenPayload {
  userId: string;
  role: UserRole;
  hospitalId?: string;
  type: 'access';
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface OtpVerifyResponse {
  isNewUser: boolean;
  tokens: TokenPair;
  user: Omit<User, 'password_hash'>;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
    timestamp: string;
  };
}