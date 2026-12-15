export type Role = "FARMER" | "EXPERT" | "BUYER";

export type LanguagePreference = "EN" | "MR";

export type CropStatus = "PLANNED" | "GROWING" | "HARVESTED";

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

export interface CropResponse {
  id: string;
  farmerId: string;
  cropName: string;
  variety: string | null;
  areaAcres: number;
  soilType: string | null;
  irrigationType: string | null;
  state: string;
  district: string;
  sowingDate: string | null;
  expectedHarvestDate: string | null;
  actualHarvestDate: string | null;
  status: CropStatus;
  expectedYieldQuintal: number | null;
  actualYieldQuintal: number | null;
  estimatedCost: number | null;
  actualCost: number | null;
  saleRevenue: number | null;
  netProfit: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FarmerCropSummaryResponse {
  totalCrops: number;
  activeCropsCount: number;
  activeAreaAcres: number;
  harvestedCount: number;
  totalCost: number;
  totalRevenue: number;
  netProfitLoss: number;
}

export interface FarmerCropsListResponse {
  summary: FarmerCropSummaryResponse;
  crops: CropResponse[];
}

export interface CreateCropPayload {
  cropName: string;
  variety?: string | null;
  areaAcres: number;
  soilType?: string | null;
  irrigationType?: string | null;
  state?: string | null;
  district?: string | null;
  sowingDate?: string | null;
  expectedHarvestDate?: string | null;
  expectedYieldQuintal?: number | null;
  estimatedCost?: number | null;
  notes?: string | null;
}

export interface UpdateCropPayload extends CreateCropPayload {
  actualHarvestDate?: string | null;
  actualYieldQuintal?: number | null;
  actualCost?: number | null;
  saleRevenue?: number | null;
}

export interface UpdateCropStatusPayload {
  status: CropStatus;
  actualHarvestDate?: string | null;
  actualYieldQuintal?: number | null;
  actualCost?: number | null;
  saleRevenue?: number | null;
  notes?: string | null;
}

export type MandiSource = "DATA_GOV_IN" | "SEED";

export interface MandiPriceResponse {
  id: string;
  state: string;
  district: string;
  marketName: string;
  commodity: string;
  variety: string | null;
  grade: string | null;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  arrivalDate: string;
  source: MandiSource;
  fetchedAt: string;
}

export interface MandiMarketHighlight {
  marketName: string;
  district: string;
  state: string;
  commodity: string;
  modalPrice: number;
}

export interface MandiSummaryStats {
  avgModalPrice: number;
  highestMarket: MandiMarketHighlight | null;
  lowestMarket: MandiMarketHighlight | null;
}

export interface MandiPricesPageResponse {
  prices: MandiPriceResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  summary: MandiSummaryStats;
  lastSyncedAt: string | null;
  dataSource: string;
}

export interface MandiFiltersResponse {
  states: string[];
  districts: string[];
  commodities: string[];
}

export interface MandiTrendPoint {
  date: string;
  avgModalPrice: number;
  minPrice: number;
  maxPrice: number;
  marketCount: number;
}

export interface MandiTrendsResponse {
  commodity: string;
  state: string | null;
  points: MandiTrendPoint[];
}

export interface MandiSyncResponse {
  status: string;
  fetchedCount: number;
  upsertedCount: number;
  dataSource: string;
  syncedAt: string | null;
  message: string;
}

export type AiGenerationSource = "GEMINI" | "FALLBACK";

export type PriceTrendDirection = "RISING" | "STABLE" | "FALLING";

export interface CropScheduleMilestone {
  stage: string;
  timeframe: string;
  action: string;
}

export interface CropAiPlanResponse {
  id: string;
  cropId: string;
  language: LanguagePreference;
  modelName: string;
  generationSource: AiGenerationSource;
  predictedMinPrice: number;
  predictedMaxPrice: number;
  predictedModalPrice: number;
  priceTrendDirection: PriceTrendDirection;
  bestSellingWindow: string;
  estimatedRevenue: number;
  estimatedNetProfit: number;
  advisorySummary: string;
  schedule: CropScheduleMilestone[];
  riskAlerts: string[];
  marketContextSummary: string | null;
  generatedAt: string;
}

export type ConsultationStatus =
  | "REQUESTED"
  | "APPROVED"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";

export interface ExpertSummaryResponse {
  userId: string;
  profileId: string;
  fullName: string;
  state: string | null;
  district: string | null;
  specialization: string;
  qualification: string;
  experienceYears: number;
  languagesSpoken: string;
  bio: string | null;
  availableSlots: string[];
  isAcceptingRequests: boolean;
  verified: boolean;
  consultationFee: number;
  averageRating: number;
  reviewCount: number;
}

export interface ExpertProfileResponse {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  state: string | null;
  district: string | null;
  specialization: string;
  qualification: string;
  experienceYears: number;
  languagesSpoken: string;
  bio: string | null;
  availableSlots: string[];
  isAcceptingRequests: boolean;
  verified: boolean;
  consultationFee: number;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertExpertProfilePayload {
  specialization: string;
  qualification: string;
  experienceYears: number;
  languagesSpoken: string;
  bio?: string | null;
  availableSlots?: string[];
  isAcceptingRequests?: boolean;
  consultationFee?: number;
}

export interface CreateConsultationPayload {
  expertId: string;
  farmerCropId?: string | null;
  issueTitle: string;
  issueDescription: string;
  cropImageUrl?: string | null;
  preferredTime?: string | null;
}

export interface ConsultationDecisionPayload {
  decision: "APPROVED" | "REJECTED";
  scheduledTime?: string | null;
}

export interface CompleteConsultationPayload {
  adviceNotes: string;
  recommendedActions?: string | null;
}

export interface LinkedCropSummary {
  id: string;
  cropName: string;
  variety: string | null;
  areaAcres: number;
  sowingDate: string | null;
  status: CropStatus;
  state: string;
  district: string;
}

export interface ConsultationResponse {
  id: string;
  farmerId: string;
  farmerName: string;
  farmerState: string | null;
  farmerDistrict: string | null;
  expertId: string;
  expertName: string;
  expertSpecialization: string | null;
  farmerCropId: string | null;
  linkedCrop: LinkedCropSummary | null;
  issueTitle: string;
  issueDescription: string;
  cropImageUrl: string | null;
  preferredTime: string | null;
  scheduledTime: string | null;
  status: ConsultationStatus;
  videoRoomId: string | null;
  adviceNotes: string | null;
  recommendedActions: string | null;
  createdAt: string;
  updatedAt: string;
  hasReviewedByCurrentUser: boolean;
}

export interface VideoRoomAccessResponse {
  consultationId: string;
  videoRoomId: string;
  jitsiDomain: string;
  participantDisplayName: string;
  participantRole: "FARMER" | "EXPERT";
  issueTitle: string;
  scheduledTime: string | null;
  linkedCrop: LinkedCropSummary | null;
}

export type TradeRequestType = "READY_STOCK" | "PRODUCTION_DEMAND";

export type TradeRequestStatus =
  | "PENDING"
  | "NEGOTIATING"
  | "ACCEPTED"
  | "REJECTED"
  | "CANCELLED";

export interface MarketplaceListingResponse {
  cropId: string;
  farmerId: string;
  farmerName: string;
  state: string;
  district: string;
  cropName: string;
  variety: string | null;
  areaAcres: number;
  expectedYieldQuintal: number | null;
  actualYieldQuintal: number | null;
  expectedHarvestDate: string | null;
  actualHarvestDate: string | null;
  status: CropStatus;
}

export interface MarketplaceFarmerSummary {
  farmerId: string;
  fullName: string;
  state: string | null;
  district: string | null;
  cropSpecialties: string[];
  activeCropsCount: number;
  averageRating: number;
  reviewCount: number;
}

export interface CreateTradeRequestPayload {
  requestType: TradeRequestType;
  farmerId?: string | null;
  farmerCropId?: string | null;
  cropName?: string | null;
  variety?: string | null;
  quantityQuintal: number;
  offeredPricePerQuintal: number;
  targetDeliveryDate?: string | null;
  buyerMessage?: string | null;
}

export type FarmerTradeAction = "ACCEPT" | "COUNTER" | "REJECT";

export interface FarmerTradeActionPayload {
  action: FarmerTradeAction;
  counterPricePerQuintal?: number | null;
  farmerResponseNote?: string | null;
}

export type BuyerCounterAction = "ACCEPT_COUNTER" | "CANCEL";

export interface BuyerCounterActionPayload {
  action: BuyerCounterAction;
}

export interface TradeRequestResponse {
  id: string;
  requestType: TradeRequestType;
  status: TradeRequestStatus;
  buyerId: string;
  buyerName: string;
  buyerState: string | null;
  buyerDistrict: string | null;
  farmerId: string;
  farmerName: string;
  farmerState: string | null;
  farmerDistrict: string | null;
  farmerCropId: string | null;
  cropName: string;
  variety: string | null;
  quantityQuintal: number;
  offeredPricePerQuintal: number;
  counterPricePerQuintal: number | null;
  agreedPricePerQuintal: number | null;
  estimatedDealValue: number;
  targetDeliveryDate: string | null;
  buyerMessage: string | null;
  farmerResponseNote: string | null;
  createdAt: string;
  updatedAt: string;
  hasReviewedByCurrentUser: boolean;
}

export type NotificationType =
  | "PRICE_ALERT"
  | "TRADE_OFFER"
  | "TRADE_UPDATE"
  | "CONSULTATION_UPDATE";

export interface NotificationItemResponse {
  id: string;
  title: string;
  message: string;
  notificationType: NotificationType;
  linkPath: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationsInboxResponse {
  notifications: NotificationItemResponse[];
  unreadCount: number;
}

export interface CreatePriceAlertPayload {
  commodity: string;
  state?: string | null;
  district?: string | null;
  targetModalPrice: number;
}

export interface PriceAlertResponse {
  id: string;
  commodity: string;
  state: string | null;
  district: string | null;
  targetModalPrice: number;
  active: boolean;
  lastTriggeredAt: string | null;
  createdAt: string;
}

export interface CreateReviewPayload {
  consultationId?: string | null;
  tradeRequestId?: string | null;
  rating: number;
  comment?: string | null;
}

export interface ReviewItemResponse {
  id: string;
  reviewerFirstName: string;
  reviewerRole: Role;
  rating: number;
  comment: string | null;
  createdAt: string;
}

export interface UserTrustSummaryResponse {
  userId: string;
  averageRating: number;
  totalReviews: number;
  recentReviews: ReviewItemResponse[];
}

export type SprayVerdict = "OPTIMAL" | "CAUTION" | "AVOID";

export interface DistrictOptionResponse {
  state: string;
  district: string;
  latitude: number;
  longitude: number;
}

export interface CurrentWeatherSnapshot {
  temperatureC: number;
  relativeHumidityPercent: number;
  windSpeedKmh: number;
  precipitationProbabilityPercent: number;
}

export interface HourlySprayWindow {
  timeIso: string;
  temperatureC: number;
  relativeHumidityPercent: number;
  precipitationProbabilityPercent: number;
  windSpeedKmh: number;
  verdict: SprayVerdict;
}

export interface DailyForecastItem {
  dateIso: string;
  tempMaxC: number;
  tempMinC: number;
  maxPrecipitationProbabilityPercent: number;
  maxWindSpeedKmh: number;
}

export interface WeatherAdvisoryResponse {
  state: string;
  district: string;
  latitude: number;
  longitude: number;
  dataSource: string;
  sprayVerdict: SprayVerdict;
  bestSprayingWindow: string;
  sprayReason: string;
  irrigationAdvice: string;
  fungalRiskAlert: string;
  current: CurrentWeatherSnapshot;
  hourlyForecast: HourlySprayWindow[];
  dailyForecast: DailyForecastItem[];
  fetchedAt: string;
}

export type AgriNewsCategory =
  | "POLICY_MSP"
  | "MARKET_TRADE"
  | "AGRONOMY_PEST"
  | "WEATHER_BULLETIN";

export type AgriNewsTargetRole = "ALL" | "FARMER" | "BUYER" | "EXPERT";

export interface AgriNewsItemResponse {
  id: string;
  titleEn: string;
  titleMr: string | null;
  summaryEn: string;
  summaryMr: string | null;
  contentEn: string | null;
  contentMr: string | null;
  keyTakeawaysEn: string | null;
  keyTakeawaysMr: string | null;
  readTimeMinutes: number;
  category: AgriNewsCategory;
  targetRole: AgriNewsTargetRole;
  sourceName: string;
  externalUrl: string | null;
  expertAdvisory: boolean;
  publishedAt: string;
}

export interface CreateExpertAdvisoryPayload {
  titleEn: string;
  titleMr?: string | null;
  summaryEn: string;
  summaryMr?: string | null;
  contentEn?: string | null;
  contentMr?: string | null;
  keyTakeawaysEn?: string | null;
  keyTakeawaysMr?: string | null;
  category: AgriNewsCategory;
  targetRole?: AgriNewsTargetRole;
}

export interface NewsSyncResponse {
  insertedCount: number;
  status: string;
  externalFeedReachable: boolean;
}

export type SchemeCategory =
  | "INCOME_SUPPORT"
  | "CROP_INSURANCE"
  | "IRRIGATION_EQUIPMENT"
  | "CREDIT_LOAN"
  | "INFRASTRUCTURE";

export type SchemeApplicationStatus =
  | "SAVED"
  | "DOCUMENTS_READY"
  | "APPLIED"
  | "APPROVED";

export interface GovtSchemeResponse {
  id: string;
  schemeCode: string;
  titleEn: string;
  titleMr: string;
  ministryOrDept: string;
  stateScope: string;
  category: SchemeCategory;
  benefitSummaryEn: string;
  benefitSummaryMr: string;
  eligibilityCriteriaEn: string;
  eligibilityCriteriaMr: string;
  maxLandAcres: number | null;
  cropCategories: string;
  documentsRequiredEn: string;
  documentsRequiredMr: string;
  officialPortalUrl: string;
  eligibleForFarmer: boolean;
  eligibilityReason: string;
  bookmarkStatus: SchemeApplicationStatus | null;
  bookmarkNotes: string | null;
}

export interface SchemeDirectoryResponse {
  farmerState: string | null;
  farmerLandAcres: number;
  totalCount: number;
  eligibleCount: number;
  bookmarkedCount: number;
  schemes: GovtSchemeResponse[];
}

export interface UpsertSchemeBookmarkPayload {
  applicationStatus: SchemeApplicationStatus;
  notes?: string | null;
}

export interface SchemeBookmarkResponse {
  schemeId: string;
  applicationStatus: SchemeApplicationStatus;
  notes: string | null;
  updatedAt: string;
}
