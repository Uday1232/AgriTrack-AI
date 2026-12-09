package com.agritrack.ai;

import static org.hamcrest.Matchers.comparesEqualTo;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.agritrack.ai.dto.GeminiStructuredPlan;
import com.agritrack.auth.LanguagePreference;
import com.agritrack.auth.Role;
import com.agritrack.auth.UserRepository;
import com.agritrack.auth.dto.RegisterRequest;
import com.agritrack.farmer.FarmerCropRepository;
import com.agritrack.farmer.dto.CreateCropRequest;
import com.agritrack.mandi.MandiPriceRepository;
import com.agritrack.mandi.MandiSeedInitializer;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.web.client.ResourceAccessException;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
@ActiveProfiles("test")
class AiCropPlannerIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CropAiPlanRepository cropAiPlanRepository;

    @Autowired
    private FarmerCropRepository farmerCropRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private MandiPriceRepository mandiPriceRepository;

    @Autowired
    private MandiSeedInitializer mandiSeedInitializer;

    @MockitoSpyBean
    private GeminiClient geminiClient;

    @BeforeEach
    void resetDatabase() throws Exception {
        cropAiPlanRepository.deleteAll();
        farmerCropRepository.deleteAll();
        userRepository.deleteAll();
        if (mandiPriceRepository.count() == 0) {
            mandiSeedInitializer.run(null);
        }
    }

    @Test
    void shouldGeneratePersistAndReuseGeminiStructuredPlanWithoutSpendingExtraQuota() throws Exception {
        String farmerToken = registerAndGetToken("ai.farmer@agritrack.test", Role.FARMER);
        UUID cropId = createCrop(farmerToken, "Onion", new BigDecimal("2.00"),
                new BigDecimal("100.00"), new BigDecimal("25000.00"));

        String geminiJson = """
                ```json
                {
                  "predictedMinPrice": 2100,
                  "predictedMaxPrice": 2800,
                  "predictedModalPrice": 2500,
                  "priceTrendDirection": "RISING",
                  "bestSellingWindow": "Hold cured bulbs for 2 weeks post-harvest for Lasalgaon peak rates",
                  "advisorySummary": "Strong market momentum in Maharashtra onion mandis. Focus on drip scheduling and curing.",
                  "schedule": [
                    {"stage": "Transplanting", "timeframe": "Week 1", "action": "Transplant healthy 6-week seedlings"},
                    {"stage": "Drip & Fertigation", "timeframe": "Weeks 2-6", "action": "Apply balanced NPK via drip"},
                    {"stage": "Pest Monitoring", "timeframe": "Weeks 7-10", "action": "Monitor thrips and purple blotch"},
                    {"stage": "Curing & Grading", "timeframe": "Harvest Week", "action": "Shade-cure for 10 days before auction"}
                  ],
                  "riskAlerts": [
                    "Monitor thrips after humid evenings",
                    "Avoid early harvest before neck-fall"
                  ]
                }
                ```
                """;
        GeminiStructuredPlan parsed = geminiClient.parseStructuredPlanJson(geminiJson);
        doReturn(true).when(geminiClient).isConfigured();
        doReturn(parsed).when(geminiClient).generateCropPlan(any(), any(), any());

        // 1. POST generate -> 201 Created, persisted with grounded mandi context & profit math
        // 100.00 qtl * 2500 = 250000.00 revenue; 250000.00 - 25000.00 = 225000.00 net profit
        MvcResult firstCreate = mockMvc.perform(post("/api/v1/farmer/crops/{cropId}/ai-plan", cropId)
                        .param("lang", "EN")
                        .param("force", "false")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cropId", is(cropId.toString())))
                .andExpect(jsonPath("$.language", is("EN")))
                .andExpect(jsonPath("$.generationSource", is("GEMINI")))
                .andExpect(jsonPath("$.predictedModalPrice", comparesEqualTo(2500.00)))
                .andExpect(jsonPath("$.priceTrendDirection", is("RISING")))
                .andExpect(jsonPath("$.estimatedRevenue", comparesEqualTo(250000.00)))
                .andExpect(jsonPath("$.estimatedNetProfit", comparesEqualTo(225000.00)))
                .andExpect(jsonPath("$.schedule", hasSize(4)))
                .andExpect(jsonPath("$.riskAlerts", hasSize(2)))
                .andExpect(jsonPath("$.marketContextSummary", containsString("Maharashtra")))
                .andReturn();

        String firstPlanId = objectMapper.readTree(firstCreate.getResponse().getContentAsString())
                .get("id").asText();

        // 2. GET /ai-plan reads from PostgreSQL without calling GeminiClient again
        mockMvc.perform(get("/api/v1/farmer/crops/{cropId}/ai-plan", cropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(firstPlanId)))
                .andExpect(jsonPath("$.generationSource", is("GEMINI")));

        // 3. POST with force=false returns cached plan (200 OK) without invoking GeminiClient
        mockMvc.perform(post("/api/v1/farmer/crops/{cropId}/ai-plan", cropId)
                        .param("lang", "EN")
                        .param("force", "false")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(firstPlanId)));

        verify(geminiClient, times(1)).generateCropPlan(any(), any(), any());

        // 4. POST with force=true regenerates (201 Created) and history lists 2 records
        mockMvc.perform(post("/api/v1/farmer/crops/{cropId}/ai-plan", cropId)
                        .param("lang", "EN")
                        .param("force", "true")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id", notNullValue()));

        verify(geminiClient, times(2)).generateCropPlan(any(), any(), any());

        mockMvc.perform(get("/api/v1/farmer/crops/{cropId}/ai-plans", cropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void shouldFallbackGracefullyInEnglishAndMarathiWhenApiKeyMissingOrGeminiFails() throws Exception {
        String farmerToken = registerAndGetToken("fallback.farmer@agritrack.test", Role.FARMER);
        UUID cropId = createCrop(farmerToken, "Soybean", new BigDecimal("3.00"),
                new BigDecimal("30.00"), new BigDecimal("35000.00"));

        // Case 1: API key absent -> deterministic fallback in Marathi (MR)
        doReturn(false).when(geminiClient).isConfigured();
        mockMvc.perform(post("/api/v1/farmer/crops/{cropId}/ai-plan", cropId)
                        .param("lang", "MR")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.language", is("MR")))
                .andExpect(jsonPath("$.generationSource", is("FALLBACK")))
                .andExpect(jsonPath("$.predictedModalPrice", notNullValue()))
                .andExpect(jsonPath("$.estimatedRevenue", notNullValue()))
                .andExpect(jsonPath("$.schedule", hasSize(5)))
                .andExpect(jsonPath("$.riskAlerts", hasSize(3)))
                .andExpect(jsonPath("$.advisorySummary", containsString("पिकासाठी")));

        verify(geminiClient, never()).generateCropPlan(any(), any(), any());

        // Case 2: Gemini throws timeout/429 -> deterministic fallback in English (EN)
        doReturn(true).when(geminiClient).isConfigured();
        doThrow(new ResourceAccessException("429 Too Many Requests"))
                .when(geminiClient).generateCropPlan(any(), any(), any());

        mockMvc.perform(post("/api/v1/farmer/crops/{cropId}/ai-plan", cropId)
                        .param("lang", "EN")
                        .param("force", "true")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.language", is("EN")))
                .andExpect(jsonPath("$.generationSource", is("FALLBACK")))
                .andExpect(jsonPath("$.modelName", is("deterministic-fallback-v1")))
                .andExpect(jsonPath("$.schedule", hasSize(5)));
    }

    @Test
    void shouldEnforceIdorProtectionAndRoleIsolation() throws Exception {
        String farmerAToken = registerAndGetToken("ai.farmera@agritrack.test", Role.FARMER);
        String farmerBToken = registerAndGetToken("ai.farmerb@agritrack.test", Role.FARMER);
        String expertToken = registerAndGetToken("ai.expert@agritrack.test", Role.EXPERT);
        String buyerToken = registerAndGetToken("ai.buyer@agritrack.test", Role.BUYER);

        UUID farmerACropId = createCrop(farmerAToken, "Cotton", new BigDecimal("4.00"),
                new BigDecimal("40.00"), new BigDecimal("40000.00"));

        // GET before any plan exists returns 404
        mockMvc.perform(get("/api/v1/farmer/crops/{cropId}/ai-plan", farmerACropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerAToken))
                .andExpect(status().isNotFound());

        // Generate plan for Farmer A
        mockMvc.perform(post("/api/v1/farmer/crops/{cropId}/ai-plan", farmerACropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerAToken))
                .andExpect(status().isCreated());

        // Farmer B cannot view, generate, or list history for Farmer A's crop (404 Not Found)
        mockMvc.perform(get("/api/v1/farmer/crops/{cropId}/ai-plan", farmerACropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerBToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/v1/farmer/crops/{cropId}/ai-plans", farmerACropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerBToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/v1/farmer/crops/{cropId}/ai-plan", farmerACropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerBToken))
                .andExpect(status().isNotFound());

        // EXPERT and BUYER get 403 Forbidden
        mockMvc.perform(post("/api/v1/farmer/crops/{cropId}/ai-plan", farmerACropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/farmer/crops/{cropId}/ai-plan", farmerACropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyerToken))
                .andExpect(status().isForbidden());
    }

    private UUID createCrop(
            String token,
            String cropName,
            BigDecimal acres,
            BigDecimal expectedYield,
            BigDecimal estimatedCost
    ) throws Exception {
        CreateCropRequest req = new CreateCropRequest(
                cropName,
                "Standard",
                acres,
                "Black Cotton",
                "Drip",
                "Maharashtra",
                "Nashik",
                LocalDate.of(2026, 6, 15),
                LocalDate.of(2026, 10, 15),
                expectedYield,
                estimatedCost,
                null
        );
        MvcResult result = mockMvc.perform(post("/api/v1/farmer/crops")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return UUID.fromString(root.get("id").asText());
    }

    private String registerAndGetToken(String email, Role role) throws Exception {
        RegisterRequest req = new RegisterRequest(
                "Test " + role.name(),
                email,
                "StrongPass123",
                "9999999999",
                role,
                "Maharashtra",
                "Nashik",
                LanguagePreference.EN
        );
        MvcResult res = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        return root.get("accessToken").asText();
    }
}
