import type {
  AuthResponse,
  CreateCropPayload,
  CropResponse,
  CropStatus,
  FarmerCropsListResponse,
  LanguagePreference,
  ProblemDetail,
  Role,
  UpdateCropPayload,
  UpdateCropStatusPayload,
  UserSummary,
} from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let problem: ProblemDetail | null = null;
    try {
      problem = (await response.json()) as ProblemDetail;
    } catch {
      problem = null;
    }
    const message = problem?.detail || problem?.title || `Request failed (${response.status})`;
    throw new ApiError(message, response.status, problem?.errors);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function authHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
  };
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  role: Role;
  state?: string;
  district?: string;
  preferredLanguage: LanguagePreference;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  return request<AuthResponse>("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  return request<AuthResponse>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchCurrentUser(token: string): Promise<UserSummary> {
  return request<UserSummary>("/api/v1/auth/me", {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function fetchFarmerCrops(
  token: string,
  status?: CropStatus
): Promise<FarmerCropsListResponse> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return request<FarmerCropsListResponse>(`/api/v1/farmer/crops${query}`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function createFarmerCrop(
  token: string,
  payload: CreateCropPayload
): Promise<CropResponse> {
  return request<CropResponse>("/api/v1/farmer/crops", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function updateFarmerCrop(
  token: string,
  cropId: string,
  payload: UpdateCropPayload
): Promise<CropResponse> {
  return request<CropResponse>(`/api/v1/farmer/crops/${cropId}`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function updateFarmerCropStatus(
  token: string,
  cropId: string,
  payload: UpdateCropStatusPayload
): Promise<CropResponse> {
  return request<CropResponse>(`/api/v1/farmer/crops/${cropId}/status`, {
    method: "PATCH",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function deleteFarmerCrop(token: string, cropId: string): Promise<void> {
  return request<void>(`/api/v1/farmer/crops/${cropId}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
}
