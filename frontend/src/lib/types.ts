export type Role = "FARMER" | "EXPERT" | "BUYER";

export type LanguagePreference = "EN" | "MR";

export interface UserSummary {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: Role;
  state: string | null;
  district: string | null;
  preferredLanguage: LanguagePreference;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresInMs: number;
  user: UserSummary;
}

export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  errors?: Record<string, string>;
}
