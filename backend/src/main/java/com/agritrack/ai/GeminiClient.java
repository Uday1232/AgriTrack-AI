package com.agritrack.ai;

import com.agritrack.ai.dto.CropScheduleMilestone;
import com.agritrack.ai.dto.GeminiStructuredPlan;
import com.agritrack.ai.dto.MarketContextSnapshot;
import com.agritrack.auth.LanguagePreference;
import com.agritrack.farmer.FarmerCrop;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Calls Google Gemini REST API with strict JSON schema output for crop planning and price forecasting.
 */
@Component
public class GeminiClient {

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String model;
    private final String baseUrl;
    private final double temperature;

    public GeminiClient(
            RestClient geminiRestClient,
            ObjectMapper objectMapper,
            @Value("${app.ai.gemini.api-key:}") String apiKey,
            @Value("${app.ai.gemini.model:gemini-2.5-flash}") String model,
            @Value("${app.ai.gemini.base-url:https://generativelanguage.googleapis.com/v1beta}") String baseUrl,
            @Value("${app.ai.gemini.temperature:0.2}") double temperature
    ) {
        this.restClient = geminiRestClient;
        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model;
        this.baseUrl = baseUrl;
        this.temperature = temperature;
    }

    public boolean isConfigured() {
        return !apiKey.isBlank();
    }

    public String getModelName() {
        return model;
    }

    public GeminiStructuredPlan generateCropPlan(
            FarmerCrop crop,
            MarketContextSnapshot context,
            LanguagePreference language
    ) {
        if (!isConfigured()) {
            throw new IllegalStateException("GEMINI_API_KEY is not configured.");
        }

        String prompt = buildPrompt(crop, context, language);
        Map<String, Object> requestBody = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(Map.of("text", prompt)))
                ),
                "generationConfig", Map.of(
                        "temperature", temperature,
                        "responseMimeType", "application/json",
                        "responseSchema", buildResponseSchema()
                )
        );

        String endpoint = String.format("%s/models/%s:generateContent", baseUrl, model);
        GeminiApiResponse apiResponse = restClient.post()
                .uri(endpoint)
                .header("x-goog-api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(requestBody)
                .retrieve()
                .body(GeminiApiResponse.class);

        if (apiResponse == null || apiResponse.candidates() == null || apiResponse.candidates().isEmpty()) {
            throw new IllegalStateException("Gemini API returned no candidates.");
        }

        Candidate first = apiResponse.candidates().getFirst();
        if (first.content() == null || first.content().parts() == null || first.content().parts().isEmpty()) {
            throw new IllegalStateException("Gemini API candidate contained no content parts.");
        }

        String rawJson = first.content().parts().getFirst().text();
        return parseStructuredPlanJson(rawJson);
    }

    public GeminiStructuredPlan parseStructuredPlanJson(String rawJson) {
        if (rawJson == null || rawJson.isBlank()) {
            throw new IllegalStateException("Empty Gemini JSON output.");
        }

        String cleaned = stripCodeFences(rawJson.trim());
        try {
            GeminiStructuredPlan parsed = objectMapper.readValue(cleaned, GeminiStructuredPlan.class);
            if (parsed.predictedMinPrice() == null
                    || parsed.predictedMaxPrice() == null
                    || parsed.predictedModalPrice() == null
                    || parsed.schedule() == null
                    || parsed.schedule().isEmpty()) {
                throw new IllegalStateException("Gemini JSON missing required forecast or schedule fields.");
            }

            BigDecimal min = parsed.predictedMinPrice().max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            BigDecimal max = parsed.predictedMaxPrice().max(min).setScale(2, RoundingMode.HALF_UP);
            BigDecimal modal = parsed.predictedModalPrice()
                    .max(min)
                    .min(max)
                    .setScale(2, RoundingMode.HALF_UP);

            List<CropScheduleMilestone> safeSchedule = parsed.schedule().stream()
                    .filter(m -> m != null && m.stage() != null && m.action() != null)
                    .toList();
            List<String> safeAlerts = parsed.riskAlerts() == null
                    ? List.of()
                    : parsed.riskAlerts().stream().filter(a -> a != null && !a.isBlank()).toList();

            if (safeSchedule.isEmpty()) {
                throw new IllegalStateException("Gemini JSON contained no valid milestones.");
            }

            return new GeminiStructuredPlan(
                    min,
                    max,
                    modal,
                    parsed.priceTrendDirection() != null ? parsed.priceTrendDirection() : PriceTrendDirection.STABLE,
                    parsed.bestSellingWindow() != null ? parsed.bestSellingWindow().trim() : "",
                    parsed.advisorySummary() != null ? parsed.advisorySummary().trim() : "",
                    safeSchedule,
                    safeAlerts
            );
        } catch (IllegalStateException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to parse Gemini structured JSON output", ex);
        }
    }

    private String stripCodeFences(String text) {
        if (text.startsWith("```")) {
            int firstNewline = text.indexOf('\n');
            int lastFence = text.lastIndexOf("```");
            if (firstNewline > 0 && lastFence > firstNewline) {
                return text.substring(firstNewline + 1, lastFence).trim();
            }
        }
        return text;
    }

    private String buildPrompt(
            FarmerCrop crop,
            MarketContextSnapshot context,
            LanguagePreference language
    ) {
        String outputLanguage = language == LanguagePreference.MR
                ? "Marathi (मराठी, Devanagari script) for all text fields (bestSellingWindow, advisorySummary, stage, timeframe, action, riskAlerts)"
                : "English for all text fields";

        return """
                You are an expert Indian agronomist and APMC market analyst for AgriTrack AI.
                Generate a practical, farmer-friendly crop action plan and harvest price forecast.

                Crop Details:
                - Crop: %s (Variety: %s)
                - Area: %s acres
                - Location: %s, %s, India
                - Soil Type: %s | Irrigation: %s
                - Status: %s
                - Sowing Date: %s | Expected Harvest Date: %s
                - Expected Yield: %s quintals | Estimated Cost: ₹%s
                - Notes: %s

                Grounded Historical Mandi Context:
                %s

                Requirements:
                1. Write all descriptive text in %s.
                2. Base predictedMinPrice, predictedModalPrice, predictedMaxPrice (in INR per quintal) realistically on the mandi context above.
                3. Keep priceTrendDirection strictly one of RISING, STABLE, FALLING.
                4. Provide 4 to 6 chronological schedule milestones covering sowing/crop care, irrigation, nutrient/pest watch, and harvest/selling prep.
                5. Provide 2 to 4 concise, actionable riskAlerts (weather, pest, storage, or price volatility).
                """.formatted(
                crop.getCropName(),
                crop.getVariety() != null ? crop.getVariety() : "Standard",
                crop.getAreaAcres(),
                crop.getDistrict(),
                crop.getState(),
                crop.getSoilType() != null ? crop.getSoilType() : "Not specified",
                crop.getIrrigationType() != null ? crop.getIrrigationType() : "Not specified",
                crop.getStatus().name(),
                crop.getSowingDate() != null ? crop.getSowingDate() : "Not specified",
                crop.getExpectedHarvestDate() != null ? crop.getExpectedHarvestDate() : "Not specified",
                crop.getExpectedYieldQuintal() != null ? crop.getExpectedYieldQuintal() : "Not specified",
                crop.getEstimatedCost() != null ? crop.getEstimatedCost() : "Not specified",
                crop.getNotes() != null ? crop.getNotes() : "None",
                context.summaryText(),
                outputLanguage
        );
    }

    private Map<String, Object> buildResponseSchema() {
        return Map.of(
                "type", "OBJECT",
                "required", List.of(
                        "predictedMinPrice",
                        "predictedMaxPrice",
                        "predictedModalPrice",
                        "priceTrendDirection",
                        "bestSellingWindow",
                        "advisorySummary",
                        "schedule",
                        "riskAlerts"
                ),
                "properties", Map.of(
                        "predictedMinPrice", Map.of("type", "NUMBER"),
                        "predictedMaxPrice", Map.of("type", "NUMBER"),
                        "predictedModalPrice", Map.of("type", "NUMBER"),
                        "priceTrendDirection", Map.of(
                                "type", "STRING",
                                "enum", List.of("RISING", "STABLE", "FALLING")
                        ),
                        "bestSellingWindow", Map.of("type", "STRING"),
                        "advisorySummary", Map.of("type", "STRING"),
                        "schedule", Map.of(
                                "type", "ARRAY",
                                "items", Map.of(
                                        "type", "OBJECT",
                                        "required", List.of("stage", "timeframe", "action"),
                                        "properties", Map.of(
                                                "stage", Map.of("type", "STRING"),
                                                "timeframe", Map.of("type", "STRING"),
                                                "action", Map.of("type", "STRING")
                                        )
                                )
                        ),
                        "riskAlerts", Map.of(
                                "type", "ARRAY",
                                "items", Map.of("type", "STRING")
                        )
                )
        );
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record GeminiApiResponse(List<Candidate> candidates) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Candidate(Content content) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Content(List<Part> parts) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Part(String text) {
    }
}
