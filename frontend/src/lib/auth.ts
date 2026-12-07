import type { AuthResponse, Role, UserSummary } from "./types";

const TOKEN_KEY = "agritrack_token";
const USER_KEY = "agritrack_user";

export function saveSession(auth: AuthResponse): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, auth.accessToken);
  localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getCachedUser(): UserSummary | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserSummary;
  } catch {
    return null;
  }
}

export function updateCachedUser(user: UserSummary): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getRoleHomePath(role: Role): string {
  switch (role) {
    case "FARMER":
      return "/farmer";
    case "EXPERT":
      return "/expert";
    case "BUYER":
      return "/buyer";
  }
}
