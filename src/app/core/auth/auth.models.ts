// The same shapes as the Java records in the backend

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  username: string;
  phoneNumber: string | null;
  password: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
}

export type UserRole = 'SUPERADMIN' | 'ADMIN' | 'VIEWER' | 'CLIENT';

export interface UserResponse {
  id: number;
  email: string;
  username: string;
  phoneNumber: string | null;
  emailVerifiedAt: string | null;
  userRole: UserRole;
  companyRef: string | null;
  type: 'PERSON' | 'COMPANY';
  avatarUrl: string | null;
  active: boolean;
}

// What JwtService puts inside the access token
export interface TokenPayload {
  sub: string; // the user id
  role: UserRole;
  iat: number; // created, in seconds
  exp: number; // ends, in seconds
}
