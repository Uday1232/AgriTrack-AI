package com.agritrack.review;

import static org.hamcrest.Matchers.comparesEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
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
import com.agritrack.common.notification.NotificationRepository;
import com.agritrack.common.review.ReviewRepository;
import com.agritrack.common.review.dto.CreateReviewRequest;
import com.agritrack.expert.ConsultationRepository;
import com.agritrack.expert.ConsultationStatus;
import com.agritrack.expert.ExpertProfileRepository;
import com.agritrack.expert.dto.CompleteConsultationRequest;
import com.agritrack.expert.dto.ConsultationDecisionRequest;
import com.agritrack.expert.dto.CreateConsultationRequest;
import com.agritrack.expert.dto.UpsertExpertProfileRequest;
import com.agritrack.farmer.CropStatus;
import com.agritrack.farmer.FarmerCropRepository;
import com.agritrack.farmer.dto.CreateCropRequest;
import com.agritrack.farmer.dto.UpdateCropStatusRequest;
import com.agritrack.marketplace.TradeRequestRepository;
import com.agritrack.marketplace.TradeRequestType;
import com.agritrack.marketplace.dto.CreateTradeRequestPayload;
import com.agritrack.marketplace.dto.FarmerTradeActionPayload;
import com.agritrack.marketplace.dto.FarmerTradeActionPayload.FarmerAction;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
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
class TrustRatingIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private TradeRequestRepository tradeRequestRepository;

    @Autowired
    private ConsultationRepository consultationRepository;

    @Autowired
    private ExpertProfileRepository expertProfileRepository;

    @Autowired
    private FarmerCropRepository farmerCropRepository;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void resetDatabase() {
        reviewRepository.deleteAll();
        notificationRepository.deleteAll();
        tradeRequestRepository.deleteAll();
        consultationRepository.deleteAll();
        expertProfileRepository.deleteAll();
        farmerCropRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void shouldSubmitRatingsAfterCompletionToggleHasReviewedAndAggregateTrustScores() throws Exception {
        RegisteredUser farmerA = registerUser("Asha Deshmukh", "trust.fa@agritrack.test", Role.FARMER, "Maharashtra", "Nashik");
        RegisteredUser farmerB = registerUser("Vijay More", "trust.fb@agritrack.test", Role.FARMER, "Maharashtra", "Pune");
        RegisteredUser expert = registerUser("Dr. Priya Joshi", "trust.exp@agritrack.test", Role.EXPERT, "Maharashtra", "Pune");
        RegisteredUser buyer = registerUser("Narmada Traders", "trust.buyer@agritrack.test", Role.BUYER, "Maharashtra", "Nashik");

        upsertExpertProfile(expert.token());

        UUID consultation1 = createAndCompleteConsultation(farmerA.token(), expert.userId(), expert.token());
        UUID consultation2 = createAndCompleteConsultation(farmerB.token(), expert.userId(), expert.token());

        // Before review: hasReviewedByCurrentUser is false
        mockMvc.perform(get("/api/v1/farmer/consultations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerA.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].hasReviewedByCurrentUser", is(false)));

        // Submit ratings: 5 and 4 -> avg 4.5 across 2 reviews
        mockMvc.perform(post("/api/v1/reviews")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateReviewRequest(
                                consultation1, null, 5, "Clear blight treatment plan."
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.reviewerFirstName", is("Asha")))
                .andExpect(jsonPath("$.reviewerRole", is("FARMER")))
                .andExpect(jsonPath("$.rating", is(5)));

        mockMvc.perform(post("/api/v1/reviews")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerB.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateReviewRequest(
                                consultation2, null, 4, "Very practical spray timing."
                        ))))
                .andExpect(status().isCreated());

        // hasReviewedByCurrentUser flips to true for farmerA, remains false for expert
        mockMvc.perform(get("/api/v1/farmer/consultations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerA.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].hasReviewedByCurrentUser", is(true)));

        mockMvc.perform(get("/api/v1/expert/consultations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expert.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].hasReviewedByCurrentUser", is(false)));

        // Expert directory & trust-summary reflect aggregated 4.5 (2 reviews)
        mockMvc.perform(get("/api/v1/experts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerA.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].averageRating", comparesEqualTo(4.5)))
                .andExpect(jsonPath("$[0].reviewCount", is(2)));

        mockMvc.perform(get("/api/v1/users/{userId}/trust-summary", expert.userId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.averageRating", comparesEqualTo(4.5)))
                .andExpect(jsonPath("$.totalReviews", is(2)))
                .andExpect(jsonPath("$.recentReviews", hasSize(2)));

        // Trade rating: ACCEPTED trade -> Buyer rates Farmer A -> hasReviewedByCurrentUser toggles + farmer summary updates
        UUID cropId = createGrowingOnionCrop(farmerA.token());
        UUID tradeId = createAndAcceptTrade(buyer.token(), farmerA.userId(), cropId, farmerA.token());

        mockMvc.perform(get("/api/v1/buyer/requests")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].hasReviewedByCurrentUser", is(false)));

        mockMvc.perform(post("/api/v1/reviews")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateReviewRequest(
                                null, tradeId, 5, "Prompt farm-gate dispatch."
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.reviewerFirstName", is("Narmada")))
                .andExpect(jsonPath("$.reviewerRole", is("BUYER")));

        mockMvc.perform(get("/api/v1/buyer/requests")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].hasReviewedByCurrentUser", is(true)));

        mockMvc.perform(get("/api/v1/marketplace/farmers")
                        .param("search", "Asha")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].averageRating", comparesEqualTo(5.0)))
                .andExpect(jsonPath("$[0].reviewCount", is(1)));
    }

    @Test
    void shouldRejectIncompleteTargetsInvalidXorAndDuplicateReviewsWithProperStatuses() throws Exception {
        RegisteredUser farmer = registerUser("Sunita Kale", "dup.farmer@agritrack.test", Role.FARMER, "Maharashtra", "Nashik");
        RegisteredUser expert = registerUser("Dr. Amit Rao", "dup.exp@agritrack.test", Role.EXPERT, "Maharashtra", "Pune");
        RegisteredUser buyer = registerUser("Kisan Traders", "dup.buyer@agritrack.test", Role.BUYER, "Maharashtra", "Pune");

        UUID pendingConsult = requestConsultation(farmer.token(), expert.userId());
        UUID cropId = createGrowingOnionCrop(farmer.token());
        UUID pendingTrade = createPendingTrade(buyer.token(), farmer.userId(), cropId);

        // 400 when neither or both target IDs provided
        mockMvc.perform(post("/api/v1/reviews")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateReviewRequest(
                                null, null, 5, "Missing target"
                        ))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/reviews")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateReviewRequest(
                                pendingConsult, pendingTrade, 5, "Both targets"
                        ))))
                .andExpect(status().isBadRequest());

        // 400 when rating REQUESTED consultation or PENDING trade
        mockMvc.perform(post("/api/v1/reviews")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateReviewRequest(
                                pendingConsult, null, 5, "Too early"
                        ))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/reviews")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateReviewRequest(
                                null, pendingTrade, 4, "Not accepted yet"
                        ))))
                .andExpect(status().isBadRequest());

        // Complete consultation & rate twice -> second returns 409 Conflict
        approveAndCompleteConsultation(expert.token(), pendingConsult);
        mockMvc.perform(post("/api/v1/reviews")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateReviewRequest(
                                pendingConsult, null, 5, "First review"
                        ))))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/v1/reviews")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateReviewRequest(
                                pendingConsult, null, 3, "Duplicate review"
                        ))))
                .andExpect(status().isConflict());
    }

    @Test
    void shouldEnforceIdorAndAuthenticationOnReviewsAndTrustSummary() throws Exception {
        RegisteredUser farmerA = registerUser("Farmer One", "sec.fa@agritrack.test", Role.FARMER, "Maharashtra", "Nashik");
        RegisteredUser outsider = registerUser("Outsider Farmer", "sec.fb@agritrack.test", Role.FARMER, "Maharashtra", "Pune");
        RegisteredUser expert = registerUser("Dr. Neha Verma", "sec.exp@agritrack.test", Role.EXPERT, "Maharashtra", "Pune");
        RegisteredUser buyer = registerUser("West Agro", "sec.buyer@agritrack.test", Role.BUYER, "Maharashtra", "Mumbai");

        UUID completedConsult = createAndCompleteConsultation(farmerA.token(), expert.userId(), expert.token());
        UUID cropId = createGrowingOnionCrop(farmerA.token());
        UUID acceptedTrade = createAndAcceptTrade(buyer.token(), farmerA.userId(), cropId, farmerA.token());

        // Uninvolved user gets 404 on both consultation and trade reviews
        mockMvc.perform(post("/api/v1/reviews")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + outsider.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateReviewRequest(
                                completedConsult, null, 1, "Outsider probe"
                        ))))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/v1/reviews")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + outsider.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateReviewRequest(
                                null, acceptedTrade, 1, "Outsider trade probe"
                        ))))
                .andExpect(status().isNotFound());

        // Unauthenticated requests return 401
        mockMvc.perform(get("/api/v1/users/{userId}/trust-summary", expert.userId()))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/users/{userId}/trust-summary", outsider.userId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerA.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.averageRating", comparesEqualTo(0.0)))
                .andExpect(jsonPath("$.totalReviews", is(0)))
                .andExpect(jsonPath("$.recentReviews", hasSize(0)));
    }

    private void upsertExpertProfile(String expertToken) throws Exception {
        UpsertExpertProfileRequest profileReq = new UpsertExpertProfileRequest(
                "Horticulture",
                "PhD Agronomy",
                12,
                "English, Marathi",
                "Onion and grape disease specialist",
                List.of("10:00 AM - 12:00 PM"),
                true,
                BigDecimal.ZERO
        );
        mockMvc.perform(put("/api/v1/expert/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(profileReq)))
                .andExpect(status().isOk());
    }

    private UUID requestConsultation(String farmerToken, UUID expertId) throws Exception {
        CreateConsultationRequest req = new CreateConsultationRequest(
                expertId,
                null,
                "Leaf curl query",
                "Need preventive spray advice.",
                null,
                Instant.now().plus(1, ChronoUnit.DAYS)
        );
        MvcResult res = mockMvc.perform(post("/api/v1/farmer/consultations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        return extractId(res);
    }

    private void approveAndCompleteConsultation(String expertToken, UUID consultationId) throws Exception {
        mockMvc.perform(patch("/api/v1/expert/consultations/{id}/decision", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ConsultationDecisionRequest(
                                ConsultationStatus.APPROVED, Instant.now().plus(1, ChronoUnit.DAYS)
                        ))))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/v1/expert/consultations/{id}/complete", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CompleteConsultationRequest(
                                "Apply copper oxychloride spray.", "Repeat after 7 days."
                        ))))
                .andExpect(status().isOk());
    }

    private UUID createAndCompleteConsultation(
            String farmerToken,
            UUID expertId,
            String expertToken
    ) throws Exception {
        UUID id = requestConsultation(farmerToken, expertId);
        approveAndCompleteConsultation(expertToken, id);
        return id;
    }

    private UUID createGrowingOnionCrop(String farmerToken) throws Exception {
        CreateCropRequest cropReq = new CreateCropRequest(
                "Onion",
                "N-53 Red",
                new BigDecimal("2.50"),
                "Black Cotton",
                "Drip",
                "Maharashtra",
                "Nashik",
                LocalDate.of(2026, 7, 1),
                LocalDate.of(2026, 10, 20),
                new BigDecimal("75.00"),
                new BigDecimal("35000.00"),
                "Clean harvest lot"
        );
        MvcResult res = mockMvc.perform(post("/api/v1/farmer/crops")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(cropReq)))
                .andExpect(status().isCreated())
                .andReturn();
        UUID cropId = extractId(res);

        mockMvc.perform(patch("/api/v1/farmer/crops/{id}/status", cropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateCropStatusRequest(
                                CropStatus.GROWING, null, null, null, null, null
                        ))))
                .andExpect(status().isOk());
        return cropId;
    }

    private UUID createPendingTrade(String buyerToken, UUID farmerId, UUID cropId) throws Exception {
        CreateTradeRequestPayload payload = new CreateTradeRequestPayload(
                TradeRequestType.READY_STOCK,
                farmerId,
                cropId,
                "Onion",
                "N-53 Red",
                new BigDecimal("30.00"),
                new BigDecimal("2400.00"),
                LocalDate.of(2026, 11, 5),
                "Farm-gate pickup"
        );
        MvcResult res = mockMvc.perform(post("/api/v1/buyer/requests")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isCreated())
                .andReturn();
        return extractId(res);
    }

    private UUID createAndAcceptTrade(
            String buyerToken,
            UUID farmerId,
            UUID cropId,
            String farmerToken
    ) throws Exception {
        UUID tradeId = createPendingTrade(buyerToken, farmerId, cropId);
        mockMvc.perform(patch("/api/v1/farmer/requests/{id}/decision", tradeId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new FarmerTradeActionPayload(
                                FarmerAction.ACCEPT, null, "Confirmed dispatch"
                        ))))
                .andExpect(status().isOk());
        return tradeId;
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
