import type { ApiErrorDetail, ApiErrorResponse } from "@/types/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000/api";

const AUTH_TOKEN_STORAGE_KEY = "statesync_auth_token";
let memoryAuthToken: string | null = null;

export function getStoredAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || memoryAuthToken;
  } catch {
    return memoryAuthToken;
  }
}

export function setStoredAuthToken(token: string): void {
  memoryAuthToken = token;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage restriction (e.g., Safari private browsing quota)
  }
}

export function clearStoredAuthToken(): void {
  memoryAuthToken = null;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage error
  }
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: ApiErrorDetail[];

  constructor(
    status: number,
    code: string,
    message: string,
    details?: ApiErrorDetail[]
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, headers, ...rest } = options;
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
  const storedToken = getStoredAuthToken();

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(storedToken ? { Authorization: `Bearer ${storedToken}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiClientError(
      0,
      "NETWORK_ERROR",
      "Unable to reach the StateSync Studio server. Please verify the backend is running."
    );
  }

  let data: unknown = null;
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    data = await response.json().catch(() => null);
  }

  if (!response.ok) {
    if (response.status === 401 && endpoint.startsWith("/auth/me")) {
      clearStoredAuthToken();
    }
    const errPayload = data as Partial<ApiErrorResponse> | null;
    const message =
      errPayload?.error?.message ??
      `Request failed with status ${response.status}`;
    const code = errPayload?.error?.code ?? "REQUEST_FAILED";
    const details = errPayload?.error?.details;
    throw new ApiClientError(response.status, code, message, details);
  }

  return data as T;
}
