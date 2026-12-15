import type {
  AgriNewsCategory,
  AgriNewsItemResponse,
  AgriNewsTargetRole,
  AuthResponse,
  BuyerCounterActionPayload,
  CompleteConsultationPayload,
  ConsultationDecisionPayload,
  ConsultationResponse,
  ConsultationStatus,
  CreateConsultationPayload,
  CreateCropPayload,
  CreateExpertAdvisoryPayload,
  CreatePriceAlertPayload,
  CreateReviewPayload,
  CreateTradeRequestPayload,
  CropAiPlanResponse,
  CropResponse,
  CropStatus,
  DistrictOptionResponse,
  ExpertProfileResponse,
  ExpertSummaryResponse,
  FarmerCropsListResponse,
  FarmerTradeActionPayload,
  LanguagePreference,
  MandiFiltersResponse,
  MandiPricesPageResponse,
  MandiSyncResponse,
  MandiTrendsResponse,
  MarketplaceFarmerSummary,
  MarketplaceListingResponse,
  NewsSyncResponse,
  NotificationItemResponse,
  NotificationsInboxResponse,
  PriceAlertResponse,
  ProblemDetail,
  ReviewItemResponse,
  Role,
  SchemeBookmarkResponse,
  SchemeCategory,
  SchemeDirectoryResponse,
  TradeRequestResponse,
  TradeRequestStatus,
  TradeRequestType,
  UpdateCropPayload,
  UpdateCropStatusPayload,
  UpsertExpertProfilePayload,
  UpsertSchemeBookmarkPayload,
  UserSummary,
  UserTrustSummaryResponse,
  VideoRoomAccessResponse,
  WeatherAdvisoryResponse,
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

export function fetchFarmerCropById(
  token: string,
  cropId: string
): Promise<CropResponse> {
  return request<CropResponse>(`/api/v1/farmer/crops/${cropId}`, {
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

export interface MandiPricesQuery {
  state?: string;
  district?: string;
  commodity?: string;
  search?: string;
  page?: number;
  size?: number;
}

export function fetchMandiPrices(
  token: string,
  query: MandiPricesQuery = {}
): Promise<MandiPricesPageResponse> {
  const params = new URLSearchParams();
  if (query.state) params.set("state", query.state);
  if (query.district) params.set("district", query.district);
  if (query.commodity) params.set("commodity", query.commodity);
  if (query.search) params.set("search", query.search);
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.size !== undefined) params.set("size", String(query.size));
  const qs = params.toString();
  return request<MandiPricesPageResponse>(`/api/v1/mandi/prices${qs ? `?${qs}` : ""}`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function fetchMandiFilters(
  token: string,
  state?: string
): Promise<MandiFiltersResponse> {
  const qs = state ? `?state=${encodeURIComponent(state)}` : "";
  return request<MandiFiltersResponse>(`/api/v1/mandi/filters${qs}`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function fetchMandiTrends(
  token: string,
  commodity: string,
  state?: string
): Promise<MandiTrendsResponse> {
  const params = new URLSearchParams({ commodity });
  if (state) params.set("state", state);
  return request<MandiTrendsResponse>(`/api/v1/mandi/trends?${params.toString()}`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function syncMandiPrices(
  token: string,
  state?: string,
  commodity?: string
): Promise<MandiSyncResponse> {
  const params = new URLSearchParams();
  if (state) params.set("state", state);
  if (commodity) params.set("commodity", commodity);
  const qs = params.toString();
  return request<MandiSyncResponse>(`/api/v1/mandi/sync${qs ? `?${qs}` : ""}`, {
    method: "POST",
    headers: authHeaders(token),
  });
}

export function generateCropAiPlan(
  token: string,
  cropId: string,
  lang: LanguagePreference,
  force = false
): Promise<CropAiPlanResponse> {
  const params = new URLSearchParams({
    lang,
    force: String(force),
  });
  return request<CropAiPlanResponse>(
    `/api/v1/farmer/crops/${cropId}/ai-plan?${params.toString()}`,
    {
      method: "POST",
      headers: authHeaders(token),
    }
  );
}

export function fetchLatestCropAiPlan(
  token: string,
  cropId: string
): Promise<CropAiPlanResponse> {
  return request<CropAiPlanResponse>(`/api/v1/farmer/crops/${cropId}/ai-plan`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function fetchCropAiPlanHistory(
  token: string,
  cropId: string
): Promise<CropAiPlanResponse[]> {
  return request<CropAiPlanResponse[]>(`/api/v1/farmer/crops/${cropId}/ai-plans`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function fetchExpertsDirectory(
  token: string,
  specialization?: string,
  search?: string
): Promise<ExpertSummaryResponse[]> {
  const params = new URLSearchParams();
  if (specialization) params.set("specialization", specialization);
  if (search) params.set("search", search);
  const qs = params.toString();
  return request<ExpertSummaryResponse[]>(`/api/v1/experts${qs ? `?${qs}` : ""}`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function fetchMyExpertProfile(token: string): Promise<ExpertProfileResponse> {
  return request<ExpertProfileResponse>("/api/v1/expert/profile", {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function upsertMyExpertProfile(
  token: string,
  payload: UpsertExpertProfilePayload
): Promise<ExpertProfileResponse> {
  return request<ExpertProfileResponse>("/api/v1/expert/profile", {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function createConsultation(
  token: string,
  payload: CreateConsultationPayload
): Promise<ConsultationResponse> {
  return request<ConsultationResponse>("/api/v1/farmer/consultations", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function fetchFarmerConsultations(
  token: string,
  status?: ConsultationStatus
): Promise<ConsultationResponse[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  return request<ConsultationResponse[]>(`/api/v1/farmer/consultations${qs}`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function cancelConsultation(
  token: string,
  consultationId: string
): Promise<ConsultationResponse> {
  return request<ConsultationResponse>(
    `/api/v1/farmer/consultations/${consultationId}/cancel`,
    {
      method: "PATCH",
      headers: authHeaders(token),
    }
  );
}

export function fetchExpertConsultations(
  token: string,
  status?: ConsultationStatus
): Promise<ConsultationResponse[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  return request<ConsultationResponse[]>(`/api/v1/expert/consultations${qs}`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function decideConsultation(
  token: string,
  consultationId: string,
  payload: ConsultationDecisionPayload
): Promise<ConsultationResponse> {
  return request<ConsultationResponse>(
    `/api/v1/expert/consultations/${consultationId}/decision`,
    {
      method: "PATCH",
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }
  );
}

export function completeConsultation(
  token: string,
  consultationId: string,
  payload: CompleteConsultationPayload
): Promise<ConsultationResponse> {
  return request<ConsultationResponse>(
    `/api/v1/expert/consultations/${consultationId}/complete`,
    {
      method: "PATCH",
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }
  );
}

export function fetchVideoRoomAccess(
  token: string,
  consultationId: string
): Promise<VideoRoomAccessResponse> {
  return request<VideoRoomAccessResponse>(`/api/v1/consultations/${consultationId}/room`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export interface MarketplaceListingsQuery {
  crop?: string;
  state?: string;
  district?: string;
  status?: "GROWING" | "HARVESTED";
}

export function fetchMarketplaceListings(
  token: string,
  query: MarketplaceListingsQuery = {}
): Promise<MarketplaceListingResponse[]> {
  const params = new URLSearchParams();
  if (query.crop) params.set("crop", query.crop);
  if (query.state) params.set("state", query.state);
  if (query.district) params.set("district", query.district);
  if (query.status) params.set("status", query.status);
  const qs = params.toString();
  return request<MarketplaceListingResponse[]>(
    `/api/v1/marketplace/listings${qs ? `?${qs}` : ""}`,
    {
      method: "GET",
      headers: authHeaders(token),
    }
  );
}

export interface MarketplaceFarmersQuery {
  state?: string;
  district?: string;
  search?: string;
}

export function fetchMarketplaceFarmers(
  token: string,
  query: MarketplaceFarmersQuery = {}
): Promise<MarketplaceFarmerSummary[]> {
  const params = new URLSearchParams();
  if (query.state) params.set("state", query.state);
  if (query.district) params.set("district", query.district);
  if (query.search) params.set("search", query.search);
  const qs = params.toString();
  return request<MarketplaceFarmerSummary[]>(
    `/api/v1/marketplace/farmers${qs ? `?${qs}` : ""}`,
    {
      method: "GET",
      headers: authHeaders(token),
    }
  );
}

export function createTradeRequest(
  token: string,
  payload: CreateTradeRequestPayload
): Promise<TradeRequestResponse> {
  return request<TradeRequestResponse>("/api/v1/buyer/requests", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function fetchBuyerTradeRequests(
  token: string,
  type?: TradeRequestType,
  status?: TradeRequestStatus
): Promise<TradeRequestResponse[]> {
  const params = new URLSearchParams();
  if (type) params.set("type", type);
  if (status) params.set("status", status);
  const qs = params.toString();
  return request<TradeRequestResponse[]>(`/api/v1/buyer/requests${qs ? `?${qs}` : ""}`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function respondToTradeRequestAsBuyer(
  token: string,
  requestId: string,
  payload: BuyerCounterActionPayload
): Promise<TradeRequestResponse> {
  return request<TradeRequestResponse>(`/api/v1/buyer/requests/${requestId}/respond`, {
    method: "PATCH",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function fetchFarmerTradeRequests(
  token: string,
  type?: TradeRequestType,
  status?: TradeRequestStatus
): Promise<TradeRequestResponse[]> {
  const params = new URLSearchParams();
  if (type) params.set("type", type);
  if (status) params.set("status", status);
  const qs = params.toString();
  return request<TradeRequestResponse[]>(`/api/v1/farmer/requests${qs ? `?${qs}` : ""}`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function decideTradeRequestAsFarmer(
  token: string,
  requestId: string,
  payload: FarmerTradeActionPayload
): Promise<TradeRequestResponse> {
  return request<TradeRequestResponse>(`/api/v1/farmer/requests/${requestId}/decision`, {
    method: "PATCH",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function fetchNotifications(
  token: string,
  unreadOnly = false
): Promise<NotificationsInboxResponse> {
  const qs = unreadOnly ? "?unreadOnly=true" : "";
  return request<NotificationsInboxResponse>(`/api/v1/notifications${qs}`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function markNotificationRead(
  token: string,
  notificationId: string
): Promise<NotificationItemResponse> {
  return request<NotificationItemResponse>(`/api/v1/notifications/${notificationId}/read`, {
    method: "PATCH",
    headers: authHeaders(token),
  });
}

export function markAllNotificationsRead(token: string): Promise<NotificationsInboxResponse> {
  return request<NotificationsInboxResponse>("/api/v1/notifications/read-all", {
    method: "PATCH",
    headers: authHeaders(token),
  });
}

export function createPriceAlert(
  token: string,
  payload: CreatePriceAlertPayload
): Promise<PriceAlertResponse> {
  return request<PriceAlertResponse>("/api/v1/farmer/price-alerts", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function fetchPriceAlerts(token: string): Promise<PriceAlertResponse[]> {
  return request<PriceAlertResponse[]>("/api/v1/farmer/price-alerts", {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function togglePriceAlert(
  token: string,
  alertId: string
): Promise<PriceAlertResponse> {
  return request<PriceAlertResponse>(`/api/v1/farmer/price-alerts/${alertId}/toggle`, {
    method: "PATCH",
    headers: authHeaders(token),
  });
}

export function deletePriceAlert(token: string, alertId: string): Promise<void> {
  return request<void>(`/api/v1/farmer/price-alerts/${alertId}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
}

export function submitReview(
  token: string,
  payload: CreateReviewPayload
): Promise<ReviewItemResponse> {
  return request<ReviewItemResponse>("/api/v1/reviews", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function fetchUserTrustSummary(
  token: string,
  userId: string
): Promise<UserTrustSummaryResponse> {
  return request<UserTrustSummaryResponse>(`/api/v1/users/${userId}/trust-summary`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function fetchWeatherAdvisory(
  token: string,
  state?: string,
  district?: string
): Promise<WeatherAdvisoryResponse> {
  const params = new URLSearchParams();
  if (state) params.set("state", state);
  if (district) params.set("district", district);
  const qs = params.toString();
  return request<WeatherAdvisoryResponse>(`/api/v1/weather/advisory${qs ? `?${qs}` : ""}`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function fetchWeatherDistricts(token: string): Promise<DistrictOptionResponse[]> {
  return request<DistrictOptionResponse[]>("/api/v1/weather/districts", {
    method: "GET",
    headers: authHeaders(token),
  });
}

export interface AgriNewsQueryParams {
  role?: AgriNewsTargetRole;
  category?: AgriNewsCategory;
  search?: string;
}

export function fetchAgriNews(
  token: string,
  params: AgriNewsQueryParams = {}
): Promise<AgriNewsItemResponse[]> {
  const qsParams = new URLSearchParams();
  if (params.role) qsParams.set("role", params.role);
  if (params.category) qsParams.set("category", params.category);
  if (params.search) qsParams.set("search", params.search);
  const qs = qsParams.toString();
  return request<AgriNewsItemResponse[]>(`/api/v1/news${qs ? `?${qs}` : ""}`, {
    method: "GET",
    headers: authHeaders(token),
  });
}

export function syncAgriNews(token: string): Promise<NewsSyncResponse> {
  return request<NewsSyncResponse>("/api/v1/news/sync", {
    method: "POST",
    headers: authHeaders(token),
  });
}

export function publishExpertAdvisory(
  token: string,
  payload: CreateExpertAdvisoryPayload
): Promise<AgriNewsItemResponse> {
  return request<AgriNewsItemResponse>("/api/v1/expert/news", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export interface GovtSchemesQueryParams {
  state?: string;
  category?: SchemeCategory;
  landAcres?: number;
  search?: string;
  eligibleOnly?: boolean;
}

export function fetchGovtSchemes(
  token: string,
  params?: GovtSchemesQueryParams
): Promise<SchemeDirectoryResponse> {
  const qs = new URLSearchParams();
  if (params?.state) qs.set("state", params.state);
  if (params?.category) qs.set("category", params.category);
  if (params?.landAcres !== undefined && !Number.isNaN(params.landAcres)) {
    qs.set("landAcres", String(params.landAcres));
  }
  if (params?.search) qs.set("search", params.search);
  if (params?.eligibleOnly) qs.set("eligibleOnly", "true");
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return request<SchemeDirectoryResponse>(`/api/v1/schemes${suffix}`, {
    headers: authHeaders(token),
  });
}

export function upsertSchemeBookmark(
  token: string,
  schemeId: string,
  payload: UpsertSchemeBookmarkPayload
): Promise<SchemeBookmarkResponse> {
  return request<SchemeBookmarkResponse>(
    `/api/v1/farmer/schemes/${schemeId}/bookmark`,
    {
      method: "PUT",
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    }
  );
}

export function removeSchemeBookmark(
  token: string,
  schemeId: string
): Promise<void> {
  return request<void>(`/api/v1/farmer/schemes/${schemeId}/bookmark`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
}
