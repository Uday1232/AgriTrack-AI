package com.agritrack.ai;

import com.agritrack.ai.dto.CropAiPlanResponse;
import com.agritrack.ai.dto.CropScheduleMilestone;
import com.agritrack.ai.dto.GeminiStructuredPlan;
import com.agritrack.ai.dto.MarketContextSnapshot;
import com.agritrack.auth.LanguagePreference;
import com.agritrack.common.exception.ResourceNotFoundException;
import com.agritrack.farmer.FarmerCrop;
import com.agritrack.farmer.FarmerCropRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Generates, caches in PostgreSQL, and retrieves bilingual AI crop plans & price forecasts.
 */
@Service
public class AiCropPlanService {

    private static final Logger log = LoggerFactory.getLogger(AiCropPlanService.class);
    private static final BigDecimal DEFAULT_BASELINE_MODAL = BigDecimal.valueOf(2400).setScale(2, RoundingMode.HALF_UP);
    private static final BigDecimal DEFAULT_YIELD_PER_ACRE = BigDecimal.valueOf(18);
    private static final String FALLBACK_MODEL_NAME = "deterministic-fallback-v1";

    private final CropAiPlanRepository cropAiPlanRepository;
    private final FarmerCropRepository farmerCropRepository;
    private final MarketContextBuilder marketContextBuilder;
    private final GeminiClient geminiClient;
    private final ObjectMapper objectMapper;

    public AiCropPlanService(
            CropAiPlanRepository cropAiPlanRepository,
            FarmerCropRepository farmerCropRepository,
            MarketContextBuilder marketContextBuilder,
            GeminiClient geminiClient,
            ObjectMapper objectMapper
    ) {
        this.cropAiPlanRepository = cropAiPlanRepository;
        this.farmerCropRepository = farmerCropRepository;
        this.marketContextBuilder = marketContextBuilder;
        this.geminiClient = geminiClient;
        this.objectMapper = objectMapper;
    }

    public record PlanGenerationResult(CropAiPlanResponse plan, boolean created) {
    }

    @Transactional
    public PlanGenerationResult generateOrGetPlan(
            UUID farmerId,
            UUID cropId,
            LanguagePreference language,
            boolean force
    ) {
        FarmerCrop crop = findOwnedCrop(farmerId, cropId);

        if (!force) {
            var existing = cropAiPlanRepository
                    .findFirstByCropIdAndFarmerIdAndLanguageOrderByGeneratedAtDesc(cropId, farmerId, language);
            if (existing.isPresent()) {
                return new PlanGenerationResult(toResponse(existing.get()), false);
            }
        }

        MarketContextSnapshot context = marketContextBuilder.build(crop);

        GeminiStructuredPlan structuredPlan;
        AiGenerationSource source;
        String modelName;

        if (geminiClient.isConfigured()) {
            try {
                structuredPlan = geminiClient.generateCropPlan(crop, context, language);
                source = AiGenerationSource.GEMINI;
                modelName = geminiClient.getModelName();
            } catch (Exception ex) {
                log.warn("Gemini plan generation failed for crop {} ({}); using deterministic fallback.", cropId, ex.getMessage());
                structuredPlan = buildDeterministicFallback(crop, context, language);
                source = AiGenerationSource.FALLBACK;
                modelName = FALLBACK_MODEL_NAME;
            }
        } else {
            log.info("GEMINI_API_KEY is not configured; generating deterministic fallback plan for crop {}.", cropId);
            structuredPlan = buildDeterministicFallback(crop, context, language);
            source = AiGenerationSource.FALLBACK;
            modelName = FALLBACK_MODEL_NAME;
        }

        BigDecimal effectiveYield = crop.getExpectedYieldQuintal() != null
                ? crop.getExpectedYieldQuintal()
                : crop.getAreaAcres().multiply(DEFAULT_YIELD_PER_ACRE);

        BigDecimal estimatedRevenue = effectiveYield
                .multiply(structuredPlan.predictedModalPrice())
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal costBaseline = crop.getActualCost() != null
                ? crop.getActualCost()
                : (crop.getEstimatedCost() != null ? crop.getEstimatedCost() : BigDecimal.ZERO);

        BigDecimal estimatedNetProfit = estimatedRevenue
                .subtract(costBaseline)
                .setScale(2, RoundingMode.HALF_UP);

        String scheduleJson = serializeJson(structuredPlan.schedule());
        String riskAlertsJson = serializeJson(structuredPlan.riskAlerts());
        String planJson = serializeJson(Map.of(
                "advisorySummary", structuredPlan.advisorySummary(),
                "schedule", structuredPlan.schedule(),
                "riskAlerts", structuredPlan.riskAlerts()
        ));
        String priceForecastJson = serializeJson(Map.of(
                "predictedMinPrice", structuredPlan.predictedMinPrice(),
                "predictedModalPrice", structuredPlan.predictedModalPrice(),
                "predictedMaxPrice", structuredPlan.predictedMaxPrice(),
                "priceTrendDirection", structuredPlan.priceTrendDirection().name(),
                "bestSellingWindow", structuredPlan.bestSellingWindow(),
                "estimatedRevenue", estimatedRevenue,
                "estimatedNetProfit", estimatedNetProfit
        ));

        CropAiPlan entity = new CropAiPlan();
        entity.setCropId(cropId);
        entity.setFarmerId(farmerId);
        entity.setLanguage(language);
        entity.setModelName(modelName);
        entity.setGenerationSource(source);
        entity.setPlanJson(planJson);
        entity.setPriceForecastJson(priceForecastJson);
        entity.setPredictedMinPrice(structuredPlan.predictedMinPrice());
        entity.setPredictedMaxPrice(structuredPlan.predictedMaxPrice());
        entity.setPredictedModalPrice(structuredPlan.predictedModalPrice());
        entity.setPriceTrendDirection(structuredPlan.priceTrendDirection());
        entity.setBestSellingWindow(truncate(structuredPlan.bestSellingWindow(), 200));
        entity.setEstimatedRevenue(estimatedRevenue);
        entity.setEstimatedNetProfit(estimatedNetProfit);
        entity.setAdvisorySummary(structuredPlan.advisorySummary());
        entity.setScheduleJson(scheduleJson);
        entity.setRiskAlertsJson(riskAlertsJson);
        entity.setMarketContextSummary(context.summaryText());

        CropAiPlan saved = cropAiPlanRepository.save(entity);
        return new PlanGenerationResult(toResponse(saved), true);
    }

    @Transactional(readOnly = true)
    public CropAiPlanResponse getLatestPlan(UUID farmerId, UUID cropId) {
        findOwnedCrop(farmerId, cropId);
        CropAiPlan plan = cropAiPlanRepository
                .findFirstByCropIdAndFarmerIdOrderByGeneratedAtDesc(cropId, farmerId)
                .orElseThrow(() -> new ResourceNotFoundException("No AI plan has been generated for this crop yet."));
        return toResponse(plan);
    }

    @Transactional(readOnly = true)
    public List<CropAiPlanResponse> listPlanHistory(UUID farmerId, UUID cropId) {
        findOwnedCrop(farmerId, cropId);
        return cropAiPlanRepository.findAllByCropIdAndFarmerIdOrderByGeneratedAtDesc(cropId, farmerId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private FarmerCrop findOwnedCrop(UUID farmerId, UUID cropId) {
        return farmerCropRepository.findByIdAndFarmerId(cropId, farmerId)
                .orElseThrow(() -> new ResourceNotFoundException("Crop not found."));
    }

    private GeminiStructuredPlan buildDeterministicFallback(
            FarmerCrop crop,
            MarketContextSnapshot context,
            LanguagePreference language
    ) {
        BigDecimal baseModal = context.latestAvgModalPrice() != null
                ? context.latestAvgModalPrice()
                : (context.avgModalPrice() != null ? context.avgModalPrice() : DEFAULT_BASELINE_MODAL);

        // Apply slight trend-weighted adjustment for harvest outlook
        BigDecimal factor = switch (context.trendDirection()) {
            case RISING -> BigDecimal.valueOf(1.04);
            case FALLING -> BigDecimal.valueOf(0.97);
            case STABLE -> BigDecimal.valueOf(1.00);
        };
        BigDecimal predictedModal = baseModal.multiply(factor).setScale(2, RoundingMode.HALF_UP);
        BigDecimal predictedMin = context.minPrice() != null
                ? context.minPrice().min(predictedModal).setScale(2, RoundingMode.HALF_UP)
                : predictedModal.multiply(BigDecimal.valueOf(0.88)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal predictedMax = context.maxPrice() != null
                ? context.maxPrice().max(predictedModal).setScale(2, RoundingMode.HALF_UP)
                : predictedModal.multiply(BigDecimal.valueOf(1.12)).setScale(2, RoundingMode.HALF_UP);

        if (language == LanguagePreference.MR) {
            return buildMarathiFallback(crop, context, predictedMin, predictedModal, predictedMax);
        }
        return buildEnglishFallback(crop, context, predictedMin, predictedModal, predictedMax);
    }

    private GeminiStructuredPlan buildEnglishFallback(
            FarmerCrop crop,
            MarketContextSnapshot context,
            BigDecimal min,
            BigDecimal modal,
            BigDecimal max
    ) {
        String sellingWindow = switch (context.trendDirection()) {
            case RISING -> "Staggered sale 2–3 weeks post-harvest as APMC rates trend upward";
            case FALLING -> "Sell primary Grade-A lot immediately at harvest; hold only dry surplus";
            case STABLE -> "Sell in 2 split batches within 10–14 days after harvest sorting";
        };

        String advisory = String.format(
                "Grounded plan for %s (%s acres in %s, %s): recent %s shows average modal rates near ₹%s/qtl (%s trend). Focus on timely moisture control, balanced nutrition, and grading before APMC auction.",
                crop.getCropName(),
                crop.getAreaAcres(),
                crop.getDistrict(),
                crop.getState(),
                context.scopeLabel(),
                modal,
                context.trendDirection().name().toLowerCase()
        );

        List<CropScheduleMilestone> schedule = List.of(
                new CropScheduleMilestone(
                        "Field Prep & Sowing",
                        "Weeks 1–2",
                        "Deep plough, apply well-decomposed FYM/compost, and treat seed before sowing."
                ),
                new CropScheduleMilestone(
                        "Establishment & Irrigation",
                        "Weeks 3–5",
                        "Maintain uniform root-zone moisture via "
                                + (crop.getIrrigationType() != null ? crop.getIrrigationType() : "scheduled irrigation")
                                + " and complete first weeding."
                ),
                new CropScheduleMilestone(
                        "Nutrition & Pest Watch",
                        "Weeks 6–9",
                        "Apply split nitrogen/potash dose and inspect weekly for sucking pests or fungal spots."
                ),
                new CropScheduleMilestone(
                        "Maturity & Curing",
                        "Weeks 10–12",
                        "Stop excess irrigation 10–12 days prior to harvest to improve shelf life and bulb/grain firmness."
                ),
                new CropScheduleMilestone(
                        "Grading & APMC Dispatch",
                        "Harvest Week",
                        "Sort produce into uniform grades and compare live district mandi arrivals before dispatch."
                )
        );

        List<String> alerts = List.of(
                "Market trend is " + context.trendDirection().name() + " (" + context.trendPercent() + "% over recent days); verify arrivals before booking transport.",
                "Avoid harvesting immediately after unseasonal rain to prevent moisture discounts at APMC auctions.",
                "Grade and clean produce at farm gate to capture upper-band rates closer to ₹" + max + "/qtl."
        );

        return new GeminiStructuredPlan(
                min,
                max,
                modal,
                context.trendDirection(),
                sellingWindow,
                advisory,
                schedule,
                alerts
        );
    }

    private GeminiStructuredPlan buildMarathiFallback(
            FarmerCrop crop,
            MarketContextSnapshot context,
            BigDecimal min,
            BigDecimal modal,
            BigDecimal max
    ) {
        String sellingWindow = switch (context.trendDirection()) {
            case RISING -> "काढणीनंतर २ ते ३ आठवड्यांत टप्प्याटप्प्याने विक्री करा (बाजारभाव तेजीत आहेत)";
            case FALLING -> "काढणी होताच प्रतवारी केलेला माल त्वरित विक्रीस न्या";
            case STABLE -> "काढणीनंतर १०–१४ दिवसांत २ टप्प्यांत मंडी दर पाहून विक्री करा";
        };

        String advisory = String.format(
                "%s (%s एकर, %s, %s) पिकासाठी बाजारभावावर आधारित नियोजन: अलीकडील मंडी दरांनुसार सरासरी सर्वसाधारण दर ₹%s/क्विंटल आहे. योग्य सिंचन, कीड नियंत्रण आणि प्रतवारीवर लक्ष केंद्रित करा.",
                crop.getCropName(),
                crop.getAreaAcres(),
                crop.getDistrict(),
                crop.getState(),
                modal
        );

        List<CropScheduleMilestone> schedule = List.of(
                new CropScheduleMilestone(
                        "जमीन मशागत व पेरणी",
                        "आठवडा १–२",
                        "खोल नांगरट करून कुजलेले शेणखत मिसळा आणि बियाणे प्रक्रिया करून पेरणी पूर्ण करा."
                ),
                new CropScheduleMilestone(
                        "उगवण व पाणी व्यवस्थापन",
                        "आठवडा ३–५",
                        "मुळांजवळ संतुलित ओलावा राखा आणि वेळेवर तणनियंत्रण करा."
                ),
                new CropScheduleMilestone(
                        "खत मात्रा व कीड निरीक्षण",
                        "आठवडा ६–९",
                        "शिफारसीप्रमाणे खतांचा दुसरा हप्ता द्या आणि रसशोषक किडी व बुरशीसाठी आठवड्यातून एकदा पाहणी करा."
                ),
                new CropScheduleMilestone(
                        "पक्वता व काढणीपूर्व तयारी",
                        "आठवडा १०–१२",
                        "काढणीपूर्वी १०–१२ दिवस आधी जादा पाणी देणे बंद करा, त्यामुळे मालाची टिकवण क्षमता वाढते."
                ),
                new CropScheduleMilestone(
                        "प्रतवारी व बाजार समिती विक्री",
                        "काढणी आठवडा",
                        "मालाची आकार व दर्जानुसार प्रतवारी करा आणि जवळच्या बाजार समित्यांतील आवक पाहून विक्री करा."
                )
        );

        List<String> alerts = List.of(
                "सध्याचा मंडी दर कल: " + context.trendDirection().name() + " (" + context.trendPercent() + "%); माल पाठवण्यापूर्वी ताजे दर तपासा.",
                "पाऊस किंवा जास्त आर्द्रतेत काढणी टाळा, अन्यथा ओलाव्यामुळे दरात कपात होऊ शकते.",
                "योग्य प्रतवारी केल्यास ₹" + max + "/क्विंटल पर्यंत उच्च दर मिळण्याची शक्यता वाढते."
        );

        return new GeminiStructuredPlan(
                min,
                max,
                modal,
                context.trendDirection(),
                sellingWindow,
                advisory,
                schedule,
                alerts
        );
    }

    private CropAiPlanResponse toResponse(CropAiPlan plan) {
        List<CropScheduleMilestone> schedule = deserializeJson(
                plan.getScheduleJson(),
                new TypeReference<>() {},
                List.of()
        );
        List<String> riskAlerts = deserializeJson(
                plan.getRiskAlertsJson(),
                new TypeReference<>() {},
                List.of()
        );

        return new CropAiPlanResponse(
                plan.getId(),
                plan.getCropId(),
                plan.getLanguage(),
                plan.getModelName(),
                plan.getGenerationSource(),
                plan.getPredictedMinPrice(),
                plan.getPredictedMaxPrice(),
                plan.getPredictedModalPrice(),
                plan.getPriceTrendDirection(),
                plan.getBestSellingWindow(),
                plan.getEstimatedRevenue(),
                plan.getEstimatedNetProfit(),
                plan.getAdvisorySummary(),
                schedule,
                riskAlerts,
                plan.getMarketContextSummary(),
                plan.getGeneratedAt()
        );
    }

    private String serializeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to serialize AI plan payload", ex);
        }
    }

    private <T> T deserializeJson(String json, TypeReference<T> typeRef, T fallback) {
        if (json == null || json.isBlank()) {
            return fallback;
        }
        try {
            return objectMapper.readValue(json, typeRef);
        } catch (Exception ex) {
            return fallback;
        }
    }

    private String truncate(String value, int maxLen) {
        if (value == null || value.length() <= maxLen) {
            return value;
        }
        return value.substring(0, maxLen);
    }
}
