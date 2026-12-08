export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  user: User;
  token?: string;
}

export interface LogoutResponse {
  success: boolean;
  message: string;
}

export interface HealthResponse {
  success: boolean;
  application: string;
  status: string;
  database: {
    status: "disconnected" | "connected" | "connecting" | "disconnecting";
    connected: boolean;
  };
  timestamp: string;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}
