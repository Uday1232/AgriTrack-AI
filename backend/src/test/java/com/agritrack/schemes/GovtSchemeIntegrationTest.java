package com.agritrack.schemes;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.agritrack.auth.LanguagePreference;
import com.agritrack.auth.Role;
import com.agritrack.auth.UserRepository;
import com.agritrack.auth.dto.RegisterRequest;
import com.agritrack.farmer.FarmerCropRepository;
import com.agritrack.farmer.dto.CreateCropRequest;
import com.agritrack.schemes.dto.UpsertSchemeBookmarkRequest;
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
class GovtSchemeIntegrationTest {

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
    private FarmerSchemeBookmarkRepository bookmarkRepository;

    @Autowired
    private GovtSchemeRepository schemeRepository;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void resetState() {
        bookmarkRepository.deleteAll();
        farmerCropRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void shouldLoadBilingualSeededSchemesAndMatchStateAndLandAcreage() throws Exception {
        String farmerToken = registerAndGetToken("scheme.mh@agritrack.test", Role.FARMER, "Maharashtra", "Nashik");

        // Farmer registers two active crops totaling 3.50 acres
        createCrop(farmerToken, "Onion", new BigDecimal("2.00"), "Maharashtra", "Nashik");
        createCrop(farmerToken, "Pomegranate", new BigDecimal("1.50"), "Maharashtra", "Nashik");

        // Auto-resolved state (Maharashtra) & acreage (3.50) -> all 8 seeded schemes eligible with EN & MR text
        mockMvc.perform(get("/api/v1/schemes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.farmerState", is("Maharashtra")))
                .andExpect(jsonPath("$.farmerLandAcres", is(3.5)))
                .andExpect(jsonPath("$.totalCount", is(8)))
                .andExpect(jsonPath("$.eligibleCount", is(8)))
                .andExpect(jsonPath("$.schemes", hasSize(8)))
                .andExpect(jsonPath("$.schemes[0].titleEn", notNullValue()))
                .andExpect(jsonPath("$.schemes[0].titleMr", notNullValue()))
                .andExpect(jsonPath("$.schemes[0].documentsRequiredMr", notNullValue()));

        // Override state to Punjab with eligibleOnly=true -> excludes MH_POCRA & MAHADBT_HORTICULTURE (6 remaining)
        mockMvc.perform(get("/api/v1/schemes")
                        .param("state", "Punjab")
                        .param("eligibleOnly", "true")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.farmerState", is("Punjab")))
                .andExpect(jsonPath("$.totalCount", is(6)))
                .andExpect(jsonPath("$.schemes[*].schemeCode", not(hasItem("MH_POCRA"))))
                .andExpect(jsonPath("$.schemes[*].schemeCode", not(hasItem("MAHADBT_HORTICULTURE"))));

        // Override landAcres=8.00 in Maharashtra -> SMAM_MECH (5.00 acre ceiling) marked ineligible & filtered when eligibleOnly=true
        mockMvc.perform(get("/api/v1/schemes")
                        .param("state", "Maharashtra")
                        .param("landAcres", "8.00")
                        .param("category", "IRRIGATION_EQUIPMENT")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.schemes[?(@.schemeCode=='SMAM_MECH')].eligibleForFarmer", hasItem(false)))
                .andExpect(jsonPath("$.schemes[?(@.schemeCode=='MAHADBT_HORTICULTURE')].eligibleForFarmer", hasItem(true)));

        mockMvc.perform(get("/api/v1/schemes")
                        .param("state", "Maharashtra")
                        .param("landAcres", "8.00")
                        .param("eligibleOnly", "true")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCount", is(7)))
                .andExpect(jsonPath("$.schemes[*].schemeCode", not(hasItem("SMAM_MECH"))));
    }

    @Test
    void shouldManageBookmarkLifecycleWithFarmerIsolationAndRbac() throws Exception {
        String farmerAToken = registerAndGetToken("farmer.a@agritrack.test", Role.FARMER, "Maharashtra", "Pune");
        String farmerBToken = registerAndGetToken("farmer.b@agritrack.test", Role.FARMER, "Maharashtra", "Satara");
        String buyerToken = registerAndGetToken("buyer@agritrack.test", Role.BUYER, "Maharashtra", "Mumbai");
        String expertToken = registerAndGetToken("expert@agritrack.test", Role.EXPERT, "Maharashtra", "Nagpur");

        GovtScheme pmKisan = schemeRepository.findAllByActiveTrueOrderByStateScopeAscCreatedAtAsc()
                .stream()
                .filter(s -> "PM_KISAN".equals(s.getSchemeCode()))
                .findFirst()
                .orElseThrow();
        assertThat(pmKisan.getTitleMr()).isNotBlank();

        // Unauthenticated blocked
        mockMvc.perform(get("/api/v1/schemes"))
                .andExpect(status().isUnauthorized());

        // Non-farmers can read directory
        mockMvc.perform(get("/api/v1/schemes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyerToken))
                .andExpect(status().isOk());

        // BUYER and EXPERT blocked from bookmark mutations (403)
        UpsertSchemeBookmarkRequest saveRequest =
                new UpsertSchemeBookmarkRequest(SchemeApplicationStatus.SAVED, "7/12 extract ready");

        mockMvc.perform(put("/api/v1/farmer/schemes/{id}/bookmark", pmKisan.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(saveRequest)))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/v1/farmer/schemes/{id}/bookmark", pmKisan.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(saveRequest)))
                .andExpect(status().isForbidden());

        // Farmer A saves -> DOCUMENTS_READY -> APPLIED
        mockMvc.perform(put("/api/v1/farmer/schemes/{id}/bookmark", pmKisan.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(saveRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.schemeId", is(pmKisan.getId().toString())))
                .andExpect(jsonPath("$.applicationStatus", is("SAVED")));

        mockMvc.perform(put("/api/v1/farmer/schemes/{id}/bookmark", pmKisan.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new UpsertSchemeBookmarkRequest(SchemeApplicationStatus.DOCUMENTS_READY, "e-KYC done"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.applicationStatus", is("DOCUMENTS_READY")));

        mockMvc.perform(put("/api/v1/farmer/schemes/{id}/bookmark", pmKisan.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new UpsertSchemeBookmarkRequest(SchemeApplicationStatus.APPLIED, "Submitted at CSC"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.applicationStatus", is("APPLIED")));

        // Farmer A sees bookmarked status; Farmer B does not
        mockMvc.perform(get("/api/v1/schemes")
                        .param("search", "PM-KISAN")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookmarkedCount", is(1)))
                .andExpect(jsonPath("$.schemes[0].bookmarkStatus", is("APPLIED")))
                .andExpect(jsonPath("$.schemes[0].bookmarkNotes", is("Submitted at CSC")));

        mockMvc.perform(get("/api/v1/schemes")
                        .param("search", "PM-KISAN")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerBToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookmarkedCount", is(0)))
                .andExpect(jsonPath("$.schemes[0].bookmarkStatus", nullValue()));

        // Farmer B cannot delete Farmer A's bookmark (404), unknown scheme returns 404
        mockMvc.perform(delete("/api/v1/farmer/schemes/{id}/bookmark", pmKisan.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerBToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/v1/farmer/schemes/{id}/bookmark", UUID.randomUUID())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(saveRequest)))
                .andExpect(status().isNotFound());

        // Farmer A removes bookmark cleanly
        mockMvc.perform(delete("/api/v1/farmer/schemes/{id}/bookmark", pmKisan.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerAToken))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/schemes")
                        .param("search", "PM-KISAN")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookmarkedCount", is(0)));
    }

    private void createCrop(
            String token,
            String cropName,
            BigDecimal acres,
            String state,
            String district
    ) throws Exception {
        CreateCropRequest request = new CreateCropRequest(
                cropName,
                "Regular",
                acres,
                "Black Soil",
                "Drip",
                state,
                district,
                LocalDate.now().minusDays(20),
                LocalDate.now().plusDays(70),
                new BigDecimal("40.00"),
                new BigDecimal("25000.00"),
                "Test plot"
        );

        mockMvc.perform(post("/api/v1/farmer/crops")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated());
    }

    private String registerAndGetToken(String email, Role role, String state, String district) throws Exception {
        RegisterRequest registerRequest = new RegisterRequest(
                "Test User",
                email,
                "Password@123",
                "9876543210",
                role,
                state,
                district,
                LanguagePreference.EN
        );

        MvcResult result = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        return body.get("accessToken").asText();
    }
}
