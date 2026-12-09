package com.agritrack.marketplace;

import static org.hamcrest.Matchers.comparesEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.agritrack.auth.LanguagePreference;
import com.agritrack.auth.Role;
import com.agritrack.auth.UserRepository;
import com.agritrack.auth.dto.RegisterRequest;
import com.agritrack.farmer.CropStatus;
import com.agritrack.farmer.FarmerCropRepository;
import com.agritrack.farmer.dto.CreateCropRequest;
import com.agritrack.farmer.dto.UpdateCropStatusRequest;
import com.agritrack.marketplace.dto.BuyerCounterActionPayload;
import com.agritrack.marketplace.dto.BuyerCounterActionPayload.BuyerAction;
import com.agritrack.marketplace.dto.CreateTradeRequestPayload;
import com.agritrack.marketplace.dto.FarmerTradeActionPayload;
import com.agritrack.marketplace.dto.FarmerTradeActionPayload.FarmerAction;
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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
@ActiveProfiles("test")
class MarketplaceIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TradeRequestRepository tradeRequestRepository;

    @Autowired
    private FarmerCropRepository farmerCropRepository;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void resetDatabase() {
        tradeRequestRepository.deleteAll();
        farmerCropRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void shouldDiscoverGrowingAndHarvestedListingsWithoutLeakingPrivateFinancials() throws Exception {
        RegisteredUser farmer = registerUser("Suresh Pawar", "mkt.farmer@agritrack.test", Role.FARMER, "Maharashtra", "Nashik");
        RegisteredUser buyer = registerUser("Agro Traders", "mkt.buyer@agritrack.test", Role.BUYER, "Maharashtra", "Pune");

        // Create PLANNED crop (must NOT appear in discovery)
        createCrop(farmer.token(), "Wheat", "Lokwan", "Maharashtra", "Nashik");

        // Create GROWING Onion crop and HARVESTED Soybean crop
        UUID onionId = createCrop(farmer.token(), "Onion", "N-53 Red", "Maharashtra", "Nashik");
        advanceStatus(farmer.token(), onionId, CropStatus.GROWING);

        UUID soyId = createCrop(farmer.token(), "Soybean", "JS-335", "Maharashtra", "Nashik");
        advanceStatus(farmer.token(), soyId, CropStatus.HARVESTED);

        // Filter by crop=Onion&state=Maharashtra -> returns only Onion, hides private cost/email
        mockMvc.perform(get("/api/v1/marketplace/listings")
                        .param("crop", "Onion")
                        .param("state", "Maharashtra")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].cropName", is("Onion")))
                .andExpect(jsonPath("$[0].farmerName", is("Suresh Pawar")))
                .andExpect(jsonPath("$[0].status", is("GROWING")))
                .andExpect(jsonPath("$[0].estimatedCost").doesNotExist())
                .andExpect(jsonPath("$[0].actualCost").doesNotExist())
                .andExpect(jsonPath("$[0].saleRevenue").doesNotExist())
                .andExpect(jsonPath("$[0].email").doesNotExist());

        // Farmers directory lists Suresh Pawar with specialties
        mockMvc.perform(get("/api/v1/marketplace/farmers")
                        .param("state", "Maharashtra")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].fullName", is("Suresh Pawar")))
                .andExpect(jsonPath("$[0].cropSpecialties", hasItem("Onion")));
    }

    @Test
    void shouldSupportReadyStockAcceptAndProductionDemandCounterNegotiationFlows() throws Exception {
        RegisteredUser farmer = registerUser("Ganesh Jadhav", "neg.farmer@agritrack.test", Role.FARMER, "Maharashtra", "Nashik");
        RegisteredUser buyer = registerUser("Deshmukh Exports", "neg.buyer@agritrack.test", Role.BUYER, "Maharashtra", "Mumbai");

        UUID onionId = createCrop(farmer.token(), "Onion", "Red", "Maharashtra", "Nashik");
        advanceStatus(farmer.token(), onionId, CropStatus.HARVESTED);

        // 1. READY_STOCK offer -> Farmer ACCEPTS -> agreedPricePerQuintal = 2600.00, deal value = 130000.00
        MvcResult readyCreated = mockMvc.perform(post("/api/v1/buyer/requests")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateTradeRequestPayload(
                                TradeRequestType.READY_STOCK,
                                farmer.userId(),
                                onionId,
                                null,
                                null,
                                new BigDecimal("50.00"),
                                new BigDecimal("2600.00"),
                                LocalDate.of(2026, 12, 20),
                                "Ready to lift from Lasalgaon farm gate"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("PENDING")))
                .andExpect(jsonPath("$.cropName", is("Onion")))
                .andExpect(jsonPath("$.estimatedDealValue", comparesEqualTo(130000.00)))
                .andReturn();

        UUID readyRequestId = extractId(readyCreated);

        mockMvc.perform(patch("/api/v1/farmer/requests/{id}/decision", readyRequestId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new FarmerTradeActionPayload(
                                FarmerAction.ACCEPT,
                                null,
                                "Agreed, ready for pickup on Dec 20."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("ACCEPTED")))
                .andExpect(jsonPath("$.agreedPricePerQuintal", comparesEqualTo(2600.00)))
                .andExpect(jsonPath("$.estimatedDealValue", comparesEqualTo(130000.00)));

        // 2. PRODUCTION_DEMAND -> Farmer COUNTERs -> NEGOTIATING -> Buyer ACCEPT_COUNTER -> ACCEPTED
        MvcResult demandCreated = mockMvc.perform(post("/api/v1/buyer/requests")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateTradeRequestPayload(
                                TradeRequestType.PRODUCTION_DEMAND,
                                farmer.userId(),
                                null,
                                "Pomegranate",
                                "Bhagwa",
                                new BigDecimal("30.00"),
                                new BigDecimal("8500.00"),
                                LocalDate.of(2027, 4, 15),
                                "Can you supply 30 quintals of Grade-A Bhagwa by April?"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.requestType", is("PRODUCTION_DEMAND")))
                .andExpect(jsonPath("$.status", is("PENDING")))
                .andReturn();

        UUID demandRequestId = extractId(demandCreated);

        // Farmer counters at 9200.00/qtl
        mockMvc.perform(patch("/api/v1/farmer/requests/{id}/decision", demandRequestId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new FarmerTradeActionPayload(
                                FarmerAction.COUNTER,
                                new BigDecimal("9200.00"),
                                "Export-grade sorting costs extra; can commit at ₹9,200/qtl."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("NEGOTIATING")))
                .andExpect(jsonPath("$.counterPricePerQuintal", comparesEqualTo(9200.00)))
                .andExpect(jsonPath("$.estimatedDealValue", comparesEqualTo(276000.00)));

        // Buyer accepts counter -> ACCEPTED at 9200.00
        mockMvc.perform(patch("/api/v1/buyer/requests/{id}/respond", demandRequestId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new BuyerCounterActionPayload(BuyerAction.ACCEPT_COUNTER)
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("ACCEPTED")))
                .andExpect(jsonPath("$.agreedPricePerQuintal", comparesEqualTo(9200.00)))
                .andExpect(jsonPath("$.estimatedDealValue", comparesEqualTo(276000.00)));

        // Buyer outgoing list has 2 ACCEPTED requests
        mockMvc.perform(get("/api/v1/buyer/requests")
                        .param("status", "ACCEPTED")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void shouldEnforceIdorInvalidTransitionsAndRoleIsolation() throws Exception {
        RegisteredUser farmerA = registerUser("Farmer A", "mkt.farmera@agritrack.test", Role.FARMER, "Maharashtra", "Satara");
        RegisteredUser farmerB = registerUser("Farmer B", "mkt.farmerb@agritrack.test", Role.FARMER, "Maharashtra", "Pune");
        RegisteredUser buyerA = registerUser("Buyer A", "mkt.buyera@agritrack.test", Role.BUYER, "Maharashtra", "Mumbai");
        RegisteredUser buyerB = registerUser("Buyer B", "mkt.buyerb@agritrack.test", Role.BUYER, "Maharashtra", "Nagpur");
        RegisteredUser expert = registerUser("Expert User", "mkt.expert@agritrack.test", Role.EXPERT, "Maharashtra", "Pune");

        UUID cropId = createCrop(farmerA.token(), "Cotton", "H-4", "Maharashtra", "Satara");
        advanceStatus(farmerA.token(), cropId, CropStatus.HARVESTED);

        MvcResult created = mockMvc.perform(post("/api/v1/buyer/requests")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateTradeRequestPayload(
                                TradeRequestType.READY_STOCK,
                                farmerA.userId(),
                                cropId,
                                null,
                                null,
                                new BigDecimal("20.00"),
                                new BigDecimal("7200.00"),
                                null,
                                null
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        UUID requestId = extractId(created);

        // Cross-user IDOR: Farmer B and Buyer B get 404
        mockMvc.perform(patch("/api/v1/farmer/requests/{id}/decision", requestId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerB.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new FarmerTradeActionPayload(FarmerAction.ACCEPT, null, null)
                        )))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/api/v1/buyer/requests/{id}/respond", requestId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyerB.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new BuyerCounterActionPayload(BuyerAction.CANCEL)
                        )))
                .andExpect(status().isNotFound());

        // Invalid transition: Buyer cannot ACCEPT_COUNTER while PENDING (400)
        mockMvc.perform(patch("/api/v1/buyer/requests/{id}/respond", requestId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new BuyerCounterActionPayload(BuyerAction.ACCEPT_COUNTER)
                        )))
                .andExpect(status().isBadRequest());

        // Invalid COUNTER without price (400)
        mockMvc.perform(patch("/api/v1/farmer/requests/{id}/decision", requestId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new FarmerTradeActionPayload(FarmerAction.COUNTER, null, "Need higher price")
                        )))
                .andExpect(status().isBadRequest());

        // Farmer accepts, then another farmer action on ACCEPTED fails with 400
        mockMvc.perform(patch("/api/v1/farmer/requests/{id}/decision", requestId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new FarmerTradeActionPayload(FarmerAction.ACCEPT, null, null)
                        )))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/v1/farmer/requests/{id}/decision", requestId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new FarmerTradeActionPayload(FarmerAction.REJECT, null, null)
                        )))
                .andExpect(status().isBadRequest());

        // RBAC isolation: EXPERT gets 403 on all marketplace endpoints; FARMER gets 403 on /buyer/requests & /marketplace/listings
        mockMvc.perform(get("/api/v1/marketplace/listings")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expert.token()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/buyer/requests")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expert.token()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/farmer/requests")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expert.token()))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/buyer/requests")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerA.token()))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/marketplace/listings")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerA.token()))
                .andExpect(status().isForbidden());
    }

    private UUID createCrop(
            String farmerToken,
            String cropName,
            String variety,
            String state,
            String district
    ) throws Exception {
        CreateCropRequest req = new CreateCropRequest(
                cropName, variety, new BigDecimal("3.00"), "Black Cotton", "Drip",
                state, district, LocalDate.of(2026, 6, 15), LocalDate.of(2026, 10, 15),
                new BigDecimal("120.00"), new BigDecimal("22000.00"), null
        );
        MvcResult result = mockMvc.perform(post("/api/v1/farmer/crops")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        return extractId(result);
    }

    private void advanceStatus(String farmerToken, UUID cropId, CropStatus target) throws Exception {
        mockMvc.perform(patch("/api/v1/farmer/crops/{id}/status", cropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateCropStatusRequest(
                                target,
                                target == CropStatus.HARVESTED ? LocalDate.of(2026, 10, 20) : null,
                                target == CropStatus.HARVESTED ? new BigDecimal("115.00") : null,
                                target == CropStatus.HARVESTED ? new BigDecimal("21000.00") : null,
                                target == CropStatus.HARVESTED ? new BigDecimal("260000.00") : null,
                                null
                        ))))
                .andExpect(status().isOk());
    }

    private RegisteredUser registerUser(
            String fullName,
            String email,
            Role role,
            String state,
            String district
    ) throws Exception {
        RegisterRequest req = new RegisterRequest(
                fullName, email, "StrongPass123", "9999999999", role,
                state, district, LanguagePreference.EN
        );
        MvcResult res = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        return new RegisteredUser(
                UUID.fromString(root.get("user").get("id").asText()),
                root.get("accessToken").asText()
        );
    }

    private UUID extractId(MvcResult result) throws Exception {
        return UUID.fromString(objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asText());
    }

    private record RegisteredUser(UUID userId, String token) {
    }
}
