package com.agritrack.farmer;

import static org.hamcrest.Matchers.comparesEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.agritrack.auth.LanguagePreference;
import com.agritrack.auth.Role;
import com.agritrack.auth.UserRepository;
import com.agritrack.auth.dto.RegisterRequest;
import com.agritrack.farmer.dto.CreateCropRequest;
import com.agritrack.farmer.dto.UpdateCropRequest;
import com.agritrack.farmer.dto.UpdateCropStatusRequest;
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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class FarmerCropIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private FarmerCropRepository farmerCropRepository;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void cleanDatabase() {
        farmerCropRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void shouldSupportFullCropCrudAndLifecycleWithSummaryCalculations() throws Exception {
        String farmerToken = registerAndGetToken("suresh@agritrack.test", Role.FARMER, "Maharashtra", "Nashik");

        // 1. Create a PLANNED crop omitting state/district to test profile fallback
        CreateCropRequest onionReq = new CreateCropRequest(
                "Onion",
                "N-53 Red",
                new BigDecimal("3.00"),
                "Black Cotton",
                "Drip",
                null,
                null,
                LocalDate.of(2026, 6, 15),
                LocalDate.of(2026, 10, 15),
                new BigDecimal("180.00"),
                new BigDecimal("18000.00"),
                "Kharif planting"
        );
        UUID onionId = createCropAndReturnId(farmerToken, onionReq);

        // Fetch single crop and verify profile location fallback + initial PLANNED status
        mockMvc.perform(get("/api/v1/farmer/crops/{id}", onionId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(onionId.toString())))
                .andExpect(jsonPath("$.cropName", is("Onion")))
                .andExpect(jsonPath("$.state", is("Maharashtra")))
                .andExpect(jsonPath("$.district", is("Nashik")))
                .andExpect(jsonPath("$.status", is("PLANNED")));

        // 2. Update crop details via PUT
        UpdateCropRequest updateOnion = new UpdateCropRequest(
                "Onion",
                "Bhima Super",
                new BigDecimal("3.00"),
                "Black Cotton",
                "Drip",
                "Maharashtra",
                "Nashik",
                LocalDate.of(2026, 6, 15),
                LocalDate.of(2026, 10, 20),
                null,
                new BigDecimal("195.00"),
                null,
                new BigDecimal("19000.00"),
                null,
                null,
                "Updated variety and yield target"
        );
        mockMvc.perform(put("/api/v1/farmer/crops/{id}", onionId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateOnion)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.variety", is("Bhima Super")))
                .andExpect(jsonPath("$.expectedYieldQuintal", comparesEqualTo(195.00)));

        // 3. Advance lifecycle PLANNED -> GROWING -> HARVESTED with harvest metrics
        mockMvc.perform(patch("/api/v1/farmer/crops/{id}/status", onionId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new UpdateCropStatusRequest(CropStatus.GROWING, null, null, null, null, "Sprouting well")
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("GROWING")));

        mockMvc.perform(patch("/api/v1/farmer/crops/{id}/status", onionId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new UpdateCropStatusRequest(
                                        CropStatus.HARVESTED,
                                        LocalDate.of(2026, 10, 22),
                                        new BigDecimal("190.50"),
                                        new BigDecimal("20000.00"),
                                        new BigDecimal("65000.00"),
                                        "Sold at Lasalgaon mandi"
                                )
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("HARVESTED")))
                .andExpect(jsonPath("$.actualHarvestDate", is("2026-10-22")))
                .andExpect(jsonPath("$.actualYieldQuintal", comparesEqualTo(190.50)))
                .andExpect(jsonPath("$.actualCost", comparesEqualTo(20000.00)))
                .andExpect(jsonPath("$.saleRevenue", comparesEqualTo(65000.00)))
                .andExpect(jsonPath("$.netProfit", comparesEqualTo(45000.00)));

        // 4. Create 2 more crops (1 PLANNED 2.50 acres, 1 GROWING 1.50 acres with partial cost)
        createCropAndReturnId(farmerToken, new CreateCropRequest(
                "Soybean", "JS-335", new BigDecimal("2.50"), "Loamy", "Rainfed",
                "Maharashtra", "Nashik", LocalDate.of(2026, 7, 1), LocalDate.of(2026, 11, 1),
                new BigDecimal("25.00"), new BigDecimal("12000.00"), null
        ));
        UUID tomatoId = createCropAndReturnId(farmerToken, new CreateCropRequest(
                "Tomato", "Abhinav", new BigDecimal("1.50"), "Red Loam", "Drip",
                "Maharashtra", "Nashik", LocalDate.of(2026, 8, 1), LocalDate.of(2026, 11, 15),
                new BigDecimal("120.00"), new BigDecimal("15000.00"), null
        ));
        mockMvc.perform(patch("/api/v1/farmer/crops/{id}/status", tomatoId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new UpdateCropStatusRequest(
                                        CropStatus.GROWING, null, null, new BigDecimal("5000.00"), null, null
                                )
                        )))
                .andExpect(status().isOk());

        // 5. List all crops & verify aggregate summary totals
        mockMvc.perform(get("/api/v1/farmer/crops")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.crops", hasSize(3)))
                .andExpect(jsonPath("$.summary.totalCrops", is(3)))
                .andExpect(jsonPath("$.summary.activeCropsCount", is(2)))
                .andExpect(jsonPath("$.summary.activeAreaAcres", comparesEqualTo(4.00)))
                .andExpect(jsonPath("$.summary.harvestedCount", is(1)))
                .andExpect(jsonPath("$.summary.totalCost", comparesEqualTo(25000.00)))
                .andExpect(jsonPath("$.summary.totalRevenue", comparesEqualTo(65000.00)))
                .andExpect(jsonPath("$.summary.netProfitLoss", comparesEqualTo(40000.00)));

        // 6. Filter by status=HARVESTED
        mockMvc.perform(get("/api/v1/farmer/crops")
                        .param("status", "HARVESTED")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.crops", hasSize(1)))
                .andExpect(jsonPath("$.crops[0].id", is(onionId.toString())))
                .andExpect(jsonPath("$.summary.totalCrops", is(3)));

        // 7. Delete tomato crop and confirm 404 on subsequent lookup
        mockMvc.perform(delete("/api/v1/farmer/crops/{id}", tomatoId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/farmer/crops/{id}", tomatoId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldRejectBackwardOrInvalidStatusTransitionsWithBadRequest() throws Exception {
        String farmerToken = registerAndGetToken("transitions@agritrack.test", Role.FARMER, "Maharashtra", "Pune");
        UUID cropId = createCropAndReturnId(farmerToken, new CreateCropRequest(
                "Wheat", "Lokwan", new BigDecimal("2.00"), "Clay", "Canal",
                "Maharashtra", "Pune", null, null, null, null, null
        ));

        // Same status PLANNED -> PLANNED rejected
        mockMvc.perform(patch("/api/v1/farmer/crops/{id}/status", cropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new UpdateCropStatusRequest(CropStatus.PLANNED, null, null, null, null, null)
                        )))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Invalid Request")));

        // Advance PLANNED -> GROWING -> HARVESTED
        mockMvc.perform(patch("/api/v1/farmer/crops/{id}/status", cropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new UpdateCropStatusRequest(CropStatus.GROWING, null, null, null, null, null)
                        )))
                .andExpect(status().isOk());

        // Backward GROWING -> PLANNED rejected
        mockMvc.perform(patch("/api/v1/farmer/crops/{id}/status", cropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new UpdateCropStatusRequest(CropStatus.PLANNED, null, null, null, null, null)
                        )))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Invalid Request")));

        // Advance to HARVESTED (defaulting actualHarvestDate)
        mockMvc.perform(patch("/api/v1/farmer/crops/{id}/status", cropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new UpdateCropStatusRequest(CropStatus.HARVESTED, null, null, null, null, null)
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.actualHarvestDate", notNullValue()));

        // Backward HARVESTED -> GROWING rejected
        mockMvc.perform(patch("/api/v1/farmer/crops/{id}/status", cropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new UpdateCropStatusRequest(CropStatus.GROWING, null, null, null, null, null)
                        )))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Invalid Request")));

        // Invalid status query parameter returns 400 ProblemDetail
        mockMvc.perform(get("/api/v1/farmer/crops")
                        .param("status", "INVALID_STATUS")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Invalid Request Parameter")));
    }

    @Test
    void shouldPreventCrossFarmerIdorAndEnforceRoleIsolation() throws Exception {
        String farmerAToken = registerAndGetToken("farmera@agritrack.test", Role.FARMER, "Maharashtra", "Satara");
        String farmerBToken = registerAndGetToken("farmerb@agritrack.test", Role.FARMER, "Maharashtra", "Sangli");
        String expertToken = registerAndGetToken("expert@agritrack.test", Role.EXPERT, "Maharashtra", "Pune");
        String buyerToken = registerAndGetToken("buyer@agritrack.test", Role.BUYER, "Maharashtra", "Mumbai");

        UUID farmerACropId = createCropAndReturnId(farmerAToken, new CreateCropRequest(
                "Sugarcane", "Co-86032", new BigDecimal("4.00"), "Alluvial", "Canal",
                "Maharashtra", "Satara", null, null, null, null, null
        ));

        // Farmer B cannot read, update, patch status, or delete Farmer A's crop (404 Not Found)
        mockMvc.perform(get("/api/v1/farmer/crops/{id}", farmerACropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerBToken))
                .andExpect(status().isNotFound());

        UpdateCropRequest tamperUpdate = new UpdateCropRequest(
                "Tampered", null, new BigDecimal("1.00"), null, null,
                "Maharashtra", "Sangli", null, null, null, null, null, null, null, null, null
        );
        mockMvc.perform(put("/api/v1/farmer/crops/{id}", farmerACropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(tamperUpdate)))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/api/v1/farmer/crops/{id}/status", farmerACropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new UpdateCropStatusRequest(CropStatus.GROWING, null, null, null, null, null)
                        )))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/v1/farmer/crops/{id}", farmerACropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerBToken))
                .andExpect(status().isNotFound());

        // EXPERT and BUYER get 403 Forbidden on farmer crop endpoints
        mockMvc.perform(get("/api/v1/farmer/crops")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/farmer/crops")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateCropRequest(
                                "Cotton", null, new BigDecimal("1.00"), null, null,
                                "Maharashtra", "Nagpur", null, null, null, null, null
                        ))))
                .andExpect(status().isForbidden());
    }

    private UUID createCropAndReturnId(String token, CreateCropRequest request) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/farmer/crops")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id", notNullValue()))
                .andReturn();
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return UUID.fromString(root.get("id").asText());
    }

    private String registerAndGetToken(String email, Role role, String state, String district) throws Exception {
        RegisterRequest req = new RegisterRequest(
                "Test " + role.name(),
                email,
                "StrongPass123",
                "9999999999",
                role,
                state,
                district,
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
