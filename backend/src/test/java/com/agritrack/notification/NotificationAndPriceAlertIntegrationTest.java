package com.agritrack.notification;

import static org.hamcrest.Matchers.comparesEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.agritrack.auth.LanguagePreference;
import com.agritrack.auth.Role;
import com.agritrack.auth.UserRepository;
import com.agritrack.auth.dto.RegisterRequest;
import com.agritrack.common.notification.NotificationRepository;
import com.agritrack.expert.ConsultationRepository;
import com.agritrack.expert.ConsultationStatus;
import com.agritrack.expert.dto.ConsultationDecisionRequest;
import com.agritrack.expert.dto.CreateConsultationRequest;
import com.agritrack.farmer.CropStatus;
import com.agritrack.farmer.FarmerCropRepository;
import com.agritrack.farmer.dto.CreateCropRequest;
import com.agritrack.farmer.dto.UpdateCropStatusRequest;
import com.agritrack.mandi.AgmarknetClient;
import com.agritrack.mandi.AgmarknetClient.AgmarknetRecord;
import com.agritrack.mandi.MandiPriceRepository;
import com.agritrack.mandi.PriceAlertRepository;
import com.agritrack.mandi.dto.CreatePriceAlertRequest;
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
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
@ActiveProfiles("test")
class NotificationAndPriceAlertIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private PriceAlertRepository priceAlertRepository;

    @Autowired
    private TradeRequestRepository tradeRequestRepository;

    @Autowired
    private ConsultationRepository consultationRepository;

    @Autowired
    private FarmerCropRepository farmerCropRepository;

    @Autowired
    private MandiPriceRepository mandiPriceRepository;

    @Autowired
    private UserRepository userRepository;

    @MockitoSpyBean
    private AgmarknetClient agmarknetClient;

    @BeforeEach
    void resetDatabase() {
        notificationRepository.deleteAll();
        priceAlertRepository.deleteAll();
        tradeRequestRepository.deleteAll();
        consultationRepository.deleteAll();
        farmerCropRepository.deleteAll();
        mandiPriceRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void shouldGenerateDomainNotificationsForTradeAndConsultationEventsAndMarkRead() throws Exception {
        RegisteredUser farmer = registerUser("Ramesh Patil", "notif.farmer@agritrack.test", Role.FARMER, "Maharashtra", "Nashik");
        RegisteredUser buyer = registerUser("Sahyadri Traders", "notif.buyer@agritrack.test", Role.BUYER, "Maharashtra", "Pune");
        RegisteredUser expert = registerUser("Dr. Kavita Kulkarni", "notif.expert@agritrack.test", Role.EXPERT, "Maharashtra", "Pune");

        UUID cropId = createHarvestedOnionCrop(farmer.token());

        // 1. Buyer sends READY_STOCK offer -> Farmer receives TRADE_OFFER notification
        CreateTradeRequestPayload tradePayload = new CreateTradeRequestPayload(
                TradeRequestType.READY_STOCK,
                farmer.userId(),
                cropId,
                "Onion",
                "N-53 Red",
                new BigDecimal("40.00"),
                new BigDecimal("2100.00"),
                LocalDate.of(2026, 11, 10),
                "Immediate pickup"
        );
        MvcResult tradeResult = mockMvc.perform(post("/api/v1/buyer/requests")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(tradePayload)))
                .andExpect(status().isCreated())
                .andReturn();
        UUID tradeId = extractId(tradeResult);

        mockMvc.perform(get("/api/v1/notifications")
                        .param("unreadOnly", "true")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount", is(1)))
                .andExpect(jsonPath("$.notifications", hasSize(1)))
                .andExpect(jsonPath("$.notifications[0].notificationType", is("TRADE_OFFER")))
                .andExpect(jsonPath("$.notifications[0].linkPath", is("/farmer/requests")));

        // 2. Farmer counters offer -> Buyer receives TRADE_UPDATE notification
        FarmerTradeActionPayload counterPayload = new FarmerTradeActionPayload(
                FarmerAction.COUNTER,
                new BigDecimal("2350.00"),
                "Grade-A dry onion lot"
        );
        mockMvc.perform(patch("/api/v1/farmer/requests/{id}/decision", tradeId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(counterPayload)))
                .andExpect(status().isOk());

        MvcResult buyerInboxResult = mockMvc.perform(get("/api/v1/notifications")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount", is(1)))
                .andExpect(jsonPath("$.notifications[0].notificationType", is("TRADE_UPDATE")))
                .andExpect(jsonPath("$.notifications[0].linkPath", is("/buyer")))
                .andReturn();
        UUID buyerNotificationId = UUID.fromString(
                objectMapper.readTree(buyerInboxResult.getResponse().getContentAsString())
                        .get("notifications").get(0).get("id").asText()
        );

        // 3. Farmer requests consultation -> Expert notified; Expert approves -> Farmer gets CONSULTATION_UPDATE
        CreateConsultationRequest consultReq = new CreateConsultationRequest(
                expert.userId(),
                cropId,
                "Thrips management advice",
                "Need foliar spray dosage before harvest.",
                null,
                Instant.now().plus(1, ChronoUnit.DAYS)
        );
        MvcResult consultResult = mockMvc.perform(post("/api/v1/farmer/consultations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(consultReq)))
                .andExpect(status().isCreated())
                .andReturn();
        UUID consultationId = extractId(consultResult);

        mockMvc.perform(get("/api/v1/notifications")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expert.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount", is(1)))
                .andExpect(jsonPath("$.notifications[0].notificationType", is("CONSULTATION_UPDATE")))
                .andExpect(jsonPath("$.notifications[0].linkPath", is("/expert")));

        mockMvc.perform(patch("/api/v1/expert/consultations/{id}/decision", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expert.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ConsultationDecisionRequest(
                                ConsultationStatus.APPROVED,
                                Instant.now().plus(1, ChronoUnit.DAYS)
                        ))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/notifications")
                        .param("unreadOnly", "true")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount", is(2)))
                .andExpect(jsonPath("$.notifications[0].notificationType", is("CONSULTATION_UPDATE")))
                .andExpect(jsonPath("$.notifications[0].linkPath", is("/farmer/consultations")));

        // 4. Mark single notification read for buyer & mark all read for farmer
        mockMvc.perform(patch("/api/v1/notifications/{id}/read", buyerNotificationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read", is(true)));

        mockMvc.perform(get("/api/v1/notifications")
                        .param("unreadOnly", "true")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount", is(0)))
                .andExpect(jsonPath("$.notifications", hasSize(0)));

        mockMvc.perform(patch("/api/v1/notifications/read-all")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount", is(0)))
                .andExpect(jsonPath("$.notifications", hasSize(2)));
    }

    @Test
    void shouldTriggerPriceAlertOnceOnMandiSyncAndRespect24HourCooldown() throws Exception {
        RegisteredUser farmer = registerUser("Meena Shinde", "alert.farmer@agritrack.test", Role.FARMER, "Maharashtra", "Nashik");

        CreatePriceAlertRequest alertRequest = new CreatePriceAlertRequest(
                "Onion",
                "Maharashtra",
                "Nashik",
                new BigDecimal("2500.00")
        );
        MvcResult alertResult = mockMvc.perform(post("/api/v1/farmer/price-alerts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(alertRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.commodity", is("Onion")))
                .andExpect(jsonPath("$.targetModalPrice", comparesEqualTo(2500.00)))
                .andExpect(jsonPath("$.active", is(true)))
                .andReturn();
        UUID alertId = extractId(alertResult);

        List<AgmarknetRecord> mockedRecords = List.of(
                new AgmarknetRecord(
                        "Maharashtra",
                        "Nashik",
                        "Lasalgaon APMC",
                        "Onion",
                        "Red",
                        "FAQ",
                        new BigDecimal("2200"),
                        new BigDecimal("2900"),
                        new BigDecimal("2650"),
                        LocalDate.now()
                )
        );
        doReturn(true).when(agmarknetClient).hasApiKey();
        doReturn(mockedRecords).when(agmarknetClient).fetchLivePrices(any(), any(), any());

        // First sync crosses 2500 -> triggers 1 PRICE_ALERT notification linking to /mandi
        mockMvc.perform(post("/api/v1/mandi/sync")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token()))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/notifications")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount", is(1)))
                .andExpect(jsonPath("$.notifications[0].notificationType", is("PRICE_ALERT")))
                .andExpect(jsonPath("$.notifications[0].linkPath", is("/mandi")));

        // Second immediate sync hits 24h cooldown -> still only 1 notification
        mockMvc.perform(post("/api/v1/mandi/sync")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token()))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/notifications")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notifications", hasSize(1)));

        // Verify alert management: list, toggle off, delete
        mockMvc.perform(get("/api/v1/farmer/price-alerts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        mockMvc.perform(patch("/api/v1/farmer/price-alerts/{id}/toggle", alertId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active", is(false)));

        mockMvc.perform(delete("/api/v1/farmer/price-alerts/{id}", alertId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token()))
                .andExpect(status().isNoContent());
    }

    @Test
    void shouldEnforceStrictIdorAndRbacOnNotificationsAndPriceAlerts() throws Exception {
        RegisteredUser farmerA = registerUser("Farmer A", "idor.fa@agritrack.test", Role.FARMER, "Maharashtra", "Nashik");
        RegisteredUser farmerB = registerUser("Farmer B", "idor.fb@agritrack.test", Role.FARMER, "Maharashtra", "Pune");
        RegisteredUser buyer = registerUser("Buyer", "idor.buyer@agritrack.test", Role.BUYER, "Maharashtra", "Mumbai");

        UUID cropId = createHarvestedOnionCrop(farmerA.token());

        // Buyer sends offer -> creates a notification owned by farmerA
        mockMvc.perform(post("/api/v1/buyer/requests")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateTradeRequestPayload(
                                TradeRequestType.READY_STOCK,
                                farmerA.userId(),
                                cropId,
                                "Onion",
                                "Red",
                                new BigDecimal("20.00"),
                                new BigDecimal("2200.00"),
                                LocalDate.of(2026, 11, 15),
                                "Offer"
                        ))))
                .andExpect(status().isCreated());

        MvcResult inboxResult = mockMvc.perform(get("/api/v1/notifications")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerA.token()))
                .andExpect(status().isOk())
                .andReturn();
        UUID farmerANotifId = UUID.fromString(
                objectMapper.readTree(inboxResult.getResponse().getContentAsString())
                        .get("notifications").get(0).get("id").asText()
        );

        MvcResult alertResult = mockMvc.perform(post("/api/v1/farmer/price-alerts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreatePriceAlertRequest(
                                "Soybean", "Maharashtra", null, new BigDecimal("7000.00")
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        UUID farmerAAlertId = extractId(alertResult);

        // Farmer B gets 404 on Farmer A's notification and price alert
        mockMvc.perform(patch("/api/v1/notifications/{id}/read", farmerANotifId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerB.token()))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/api/v1/farmer/price-alerts/{id}/toggle", farmerAAlertId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerB.token()))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/v1/farmer/price-alerts/{id}", farmerAAlertId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerB.token()))
                .andExpect(status().isNotFound());

        // Buyer gets 403 on farmer price-alerts endpoint; unauthenticated gets 401
        mockMvc.perform(get("/api/v1/farmer/price-alerts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token()))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/notifications"))
                .andExpect(status().isUnauthorized());
    }

    private UUID createHarvestedOnionCrop(String farmerToken) throws Exception {
        CreateCropRequest cropReq = new CreateCropRequest(
                "Onion",
                "N-53 Red",
                new BigDecimal("3.00"),
                "Black Cotton",
                "Drip",
                "Maharashtra",
                "Nashik",
                LocalDate.of(2026, 7, 1),
                LocalDate.of(2026, 10, 20),
                new BigDecimal("90.00"),
                new BigDecimal("45000.00"),
                "Kharif harvest"
        );
        MvcResult createRes = mockMvc.perform(post("/api/v1/farmer/crops")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(cropReq)))
                .andExpect(status().isCreated())
                .andReturn();
        UUID cropId = extractId(createRes);

        mockMvc.perform(patch("/api/v1/farmer/crops/{id}/status", cropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateCropStatusRequest(
                                CropStatus.GROWING, null, null, null, null, null
                        ))))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/v1/farmer/crops/{id}/status", cropId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateCropStatusRequest(
                                CropStatus.HARVESTED,
                                LocalDate.of(2026, 10, 22),
                                new BigDecimal("88.00"),
                                new BigDecimal("42000.00"),
                                new BigDecimal("210000.00"),
                                "Ready to sell"
                        ))))
                .andExpect(status().isOk());

        return cropId;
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
