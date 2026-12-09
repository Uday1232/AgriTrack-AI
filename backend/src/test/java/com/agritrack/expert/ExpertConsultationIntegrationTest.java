package com.agritrack.expert;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.hamcrest.Matchers.startsWith;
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
import com.agritrack.expert.dto.CompleteConsultationRequest;
import com.agritrack.expert.dto.ConsultationDecisionRequest;
import com.agritrack.expert.dto.CreateConsultationRequest;
import com.agritrack.expert.dto.UpsertExpertProfileRequest;
import com.agritrack.farmer.FarmerCropRepository;
import com.agritrack.farmer.dto.CreateCropRequest;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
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
class ExpertConsultationIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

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
        consultationRepository.deleteAll();
        expertProfileRepository.deleteAll();
        farmerCropRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void shouldCreateUpdateAndFilterExpertProfilesInDirectory() throws Exception {
        RegisteredUser expert1 = registerUser("Dr. Asha Kulkarni", "asha.expert@agritrack.test", Role.EXPERT);
        RegisteredUser expert2 = registerUser("Dr. Vikram Deshmukh", "vikram.expert@agritrack.test", Role.EXPERT);
        RegisteredUser farmer = registerUser("Ramesh Shinde", "dir.farmer@agritrack.test", Role.FARMER);

        // Before profile creation, GET /expert/profile returns 404
        mockMvc.perform(get("/api/v1/expert/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expert1.token()))
                .andExpect(status().isNotFound());

        // Create profiles for both experts
        upsertProfile(expert1.token(), "Horticulture & Onion", "Ph.D. Agronomy", 12,
                "English, Marathi, Hindi", List.of("10:00 AM - 12:00 PM", "04:00 PM - 06:00 PM"), true);
        upsertProfile(expert2.token(), "Cotton & Soil Health", "M.Sc. Soil Science", 7,
                "English, Marathi", List.of("09:00 AM - 11:00 AM"), true);

        // Expert1 can read own profile
        mockMvc.perform(get("/api/v1/expert/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expert1.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.specialization", is("Horticulture & Onion")))
                .andExpect(jsonPath("$.availableSlots", hasSize(2)));

        // Directory filters by specialization
        mockMvc.perform(get("/api/v1/experts")
                        .param("specialization", "Horticulture")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].fullName", is("Dr. Asha Kulkarni")));

        // Updating expert2 to not accepting requests removes them from directory
        upsertProfile(expert2.token(), "Cotton & Soil Health", "M.Sc. Soil Science", 7,
                "English, Marathi", List.of(), false);

        mockMvc.perform(get("/api/v1/experts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void shouldRunEndToEndConsultationLifecycleWithVideoRoomAndAdviceNotes() throws Exception {
        RegisteredUser farmer = registerUser("Kisan More", "flow.farmer@agritrack.test", Role.FARMER);
        RegisteredUser expert = registerUser("Dr. Meera Joshi", "flow.expert@agritrack.test", Role.EXPERT);
        upsertProfile(expert.token(), "Vegetables & Drip", "M.Sc. Horticulture", 9,
                "English, Marathi", List.of("11:00 AM - 01:00 PM"), true);

        UUID cropId = createCrop(farmer.token(), "Onion");
        Instant preferred = Instant.parse("2026-12-12T10:30:00Z");

        // 1. Farmer submits consultation linked to own crop -> REQUESTED, no videoRoomId yet
        CreateConsultationRequest requestPayload = new CreateConsultationRequest(
                expert.userId(),
                cropId,
                "Purple blotch spots on onion leaves",
                "Seeing concentric brown lesions after morning fog.",
                "https://example.org/onion-leaf.jpg",
                preferred
        );

        MvcResult createRes = mockMvc.perform(post("/api/v1/farmer/consultations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("REQUESTED")))
                .andExpect(jsonPath("$.videoRoomId", nullValue()))
                .andExpect(jsonPath("$.linkedCrop.cropName", is("Onion")))
                .andReturn();

        UUID consultationId = UUID.fromString(
                objectMapper.readTree(createRes.getResponse().getContentAsString()).get("id").asText()
        );

        // 2. Expert sees incoming request with farmer & crop lifecycle context
        mockMvc.perform(get("/api/v1/expert/consultations")
                        .param("status", "REQUESTED")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expert.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].farmerName", is("Kisan More")))
                .andExpect(jsonPath("$[0].linkedCrop.cropName", is("Onion")))
                .andExpect(jsonPath("$[0].videoRoomId", nullValue()));

        // 3. Expert approves -> status APPROVED + secure videoRoomId generated
        Instant scheduled = Instant.parse("2026-12-12T11:00:00Z");
        mockMvc.perform(patch("/api/v1/expert/consultations/{id}/decision", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expert.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ConsultationDecisionRequest(ConsultationStatus.APPROVED, scheduled)
                        )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("APPROVED")))
                .andExpect(jsonPath("$.videoRoomId", startsWith("agritrack-")))
                .andExpect(jsonPath("$.scheduledTime", is("2026-12-12T11:00:00Z")));

        // 4. Both Farmer and Expert can fetch secure /room details while APPROVED
        mockMvc.perform(get("/api/v1/consultations/{id}/room", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jitsiDomain", is("meet.jit.si")))
                .andExpect(jsonPath("$.videoRoomId", startsWith("agritrack-")))
                .andExpect(jsonPath("$.participantRole", is("FARMER")))
                .andExpect(jsonPath("$.participantDisplayName", is("Kisan More")));

        mockMvc.perform(get("/api/v1/consultations/{id}/room", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expert.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.participantRole", is("EXPERT")))
                .andExpect(jsonPath("$.participantDisplayName", is("Dr. Meera Joshi")));

        // 5. Expert completes consultation with adviceNotes & recommendedActions
        mockMvc.perform(patch("/api/v1/expert/consultations/{id}/complete", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expert.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CompleteConsultationRequest(
                                "Early-stage purple blotch confirmed. Pause overhead irrigation for 3 days.",
                                "Spray Mancozeb 2g/L at evening; inspect field again after 7 days."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("COMPLETED")))
                .andExpect(jsonPath("$.videoRoomId", nullValue()))
                .andExpect(jsonPath("$.adviceNotes", notNullValue()));

        // 6. Farmer sees saved advice notes and /room is now closed (400)
        mockMvc.perform(get("/api/v1/farmer/consultations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status", is("COMPLETED")))
                .andExpect(jsonPath("$[0].adviceNotes", is("Early-stage purple blotch confirmed. Pause overhead irrigation for 3 days.")))
                .andExpect(jsonPath("$[0].recommendedActions", is("Spray Mancozeb 2g/L at evening; inspect field again after 7 days.")))
                .andExpect(jsonPath("$[0].videoRoomId", nullValue()));

        mockMvc.perform(get("/api/v1/consultations/{id}/room", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmer.token()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldEnforceIdorInvalidTransitionsAndRoleIsolation() throws Exception {
        RegisteredUser farmerA = registerUser("Farmer A", "idor.farmera@agritrack.test", Role.FARMER);
        RegisteredUser farmerB = registerUser("Farmer B", "idor.farmerb@agritrack.test", Role.FARMER);
        RegisteredUser expertA = registerUser("Expert A", "idor.experta@agritrack.test", Role.EXPERT);
        RegisteredUser expertB = registerUser("Expert B", "idor.expertb@agritrack.test", Role.EXPERT);
        RegisteredUser buyer = registerUser("Buyer User", "idor.buyer@agritrack.test", Role.BUYER);

        UUID farmerACropId = createCrop(farmerA.token(), "Tomato");

        // Farmer B cannot attach Farmer A's crop (404)
        mockMvc.perform(post("/api/v1/farmer/consultations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerB.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateConsultationRequest(
                                expertA.userId(), farmerACropId, "Leaf curl", "Whiteflies seen", null, null
                        ))))
                .andExpect(status().isNotFound());

        // Farmer cannot book a BUYER as an expert (404)
        mockMvc.perform(post("/api/v1/farmer/consultations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateConsultationRequest(
                                buyer.userId(), null, "Topic", "Description", null, null
                        ))))
                .andExpect(status().isNotFound());

        // Create valid consultation between Farmer A and Expert A
        MvcResult created = mockMvc.perform(post("/api/v1/farmer/consultations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateConsultationRequest(
                                expertA.userId(), farmerACropId, "Blight issue", "Lower leaves yellowing", null, null
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        UUID consultationId = UUID.fromString(
                objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asText()
        );

        // Cannot complete or enter /room while REQUESTED (400 Bad Request)
        mockMvc.perform(patch("/api/v1/expert/consultations/{id}/complete", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CompleteConsultationRequest("Notes", null))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/v1/consultations/{id}/room", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerA.token()))
                .andExpect(status().isBadRequest());

        // Invalid decision status (COMPLETED instead of APPROVED/REJECTED) returns 400
        mockMvc.perform(patch("/api/v1/expert/consultations/{id}/decision", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ConsultationDecisionRequest(ConsultationStatus.COMPLETED, null)
                        )))
                .andExpect(status().isBadRequest());

        // Approve so videoRoomId exists, then test cross-user IDOR (404)
        mockMvc.perform(patch("/api/v1/expert/consultations/{id}/decision", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertA.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ConsultationDecisionRequest(ConsultationStatus.APPROVED, null)
                        )))
                .andExpect(status().isOk());

        // Farmer B and Expert B get 404 on /room, cancel, decision, complete
        mockMvc.perform(get("/api/v1/consultations/{id}/room", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerB.token()))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/v1/consultations/{id}/room", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertB.token()))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/api/v1/farmer/consultations/{id}/cancel", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerB.token()))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/api/v1/expert/consultations/{id}/complete", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertB.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CompleteConsultationRequest("Tampered", null))))
                .andExpect(status().isNotFound());

        // BUYER can read directory (200) but gets 403 on consultation endpoints and /room
        mockMvc.perform(get("/api/v1/experts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token()))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/expert/consultations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token()))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/farmer/consultations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token()))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/consultations/{id}/room", consultationId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyer.token()))
                .andExpect(status().isForbidden());
    }

    private void upsertProfile(
            String expertToken,
            String specialization,
            String qualification,
            int experienceYears,
            String languages,
            List<String> slots,
            boolean accepting
    ) throws Exception {
        UpsertExpertProfileRequest req = new UpsertExpertProfileRequest(
                specialization,
                qualification,
                experienceYears,
                languages,
                "Field specialist supporting sustainable crop yields.",
                slots,
                accepting,
                BigDecimal.ZERO
        );
        mockMvc.perform(put("/api/v1/expert/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk());
    }

    private UUID createCrop(String farmerToken, String cropName) throws Exception {
        CreateCropRequest req = new CreateCropRequest(
                cropName, "Standard", new BigDecimal("2.50"), "Black Cotton", "Drip",
                "Maharashtra", "Nashik", LocalDate.of(2026, 6, 20),
                LocalDate.of(2026, 10, 20), new BigDecimal("100.00"), new BigDecimal("20000.00"), null
        );
        MvcResult result = mockMvc.perform(post("/api/v1/farmer/crops")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        return UUID.fromString(objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asText());
    }

    private RegisteredUser registerUser(String fullName, String email, Role role) throws Exception {
        RegisterRequest req = new RegisterRequest(
                fullName, email, "StrongPass123", "9999999999", role,
                "Maharashtra", "Nashik", LanguagePreference.EN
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

    private record RegisteredUser(UUID userId, String token) {
    }
}
