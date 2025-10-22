export interface LoginRequest {
  chainId: number;
  timestamp: number;
  walletAddress: string;
  signature: string;
}

export interface LoginResponseData {
  token?: string;
  jwt?: string;
  expires_at?: number;
  [key: string]: unknown;
}

export interface LoginResponseEnvelope {
  code?: number;
  message?: string;
  data?: LoginResponseData;
  [key: string]: unknown;
}

export interface AdminSession {
  walletAddress: string;
  signature: string;
  timestamp: number;
  jwt?: string;
  expiresAt?: number;
  response?: LoginResponseEnvelope;
}

export interface AdminAuthContextValue {
  session: AdminSession | null;
  isAuthenticated: boolean;
  isLoggingIn: boolean;
  loginError: string | null;
  login: () => Promise<void>;
  logout: () => void;
}
