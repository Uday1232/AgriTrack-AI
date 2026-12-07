package com.agritrack.auth;

import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.agritrack.auth.dto.LoginRequest;
import com.agritrack.auth.dto.RegisterRequest;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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
class AuthAndRbacIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void cleanDatabase() {
        userRepository.deleteAll();
    }

    @Test
    void shouldRegisterLoginAndFetchMeAcrossRoles() throws Exception {
        RegisterRequest farmerRequest = new RegisterRequest(
                "Ramesh Patil",
                "ramesh@agritrack.test",
                "StrongPass123",
                "9876543210",
                Role.FARMER,
                "Maharashtra",
                "Nashik",
                LanguagePreference.MR
        );

        MvcResult registerResult = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(farmerRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken", notNullValue()))
                .andExpect(jsonPath("$.tokenType", is("Bearer")))
                .andExpect(jsonPath("$.user.email", is("ramesh@agritrack.test")))
                .andExpect(jsonPath("$.user.role", is("FARMER")))
                .andExpect(jsonPath("$.user.preferredLanguage", is("MR")))
                .andReturn();

        String registeredToken = extractToken(registerResult);

        mockMvc.perform(get("/api/v1/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + registeredToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email", is("ramesh@agritrack.test")))
                .andExpect(jsonPath("$.role", is("FARMER")));

        LoginRequest loginRequest = new LoginRequest("ramesh@agritrack.test", "StrongPass123");
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken", notNullValue()))
                .andExpect(jsonPath("$.user.role", is("FARMER")));
    }

    @Test
    void shouldRejectDuplicateEmailWithConflictProblemDetail() throws Exception {
        registerAndGetToken("dup@agritrack.test", Role.BUYER);

        RegisterRequest duplicate = new RegisterRequest(
                "Duplicate Buyer",
                "DUP@agritrack.test",
                "StrongPass123",
                null,
                Role.BUYER,
                "Maharashtra",
                "Pune",
                LanguagePreference.EN
        );

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(duplicate)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.title", is("Resource Conflict")));
    }

    @Test
    void shouldRejectInvalidCredentialsAndMissingTokenWithUnauthorized() throws Exception {
        registerAndGetToken("farmer@agritrack.test", Role.FARMER);

        LoginRequest wrongPassword = new LoginRequest("farmer@agritrack.test", "WrongPass999");
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(wrongPassword)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.title", is("Authentication Failed")));

        mockMvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.title", is("Authentication Required")));
    }

    @Test
    void shouldEnforceStrictRbacIsolationBetweenFarmerExpertAndBuyer() throws Exception {
        String farmerToken = registerAndGetToken("farmer.rbac@agritrack.test", Role.FARMER);
        String expertToken = registerAndGetToken("expert.rbac@agritrack.test", Role.EXPERT);
        String buyerToken = registerAndGetToken("buyer.rbac@agritrack.test", Role.BUYER);

        // Unauthenticated requests blocked with 401
        mockMvc.perform(get("/api/v1/farmer/ping")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/expert/ping")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/buyer/ping")).andExpect(status().isUnauthorized());

        // FARMER allowed only on /farmer/ping
        mockMvc.perform(get("/api/v1/farmer/ping")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role", is("FARMER")));
        mockMvc.perform(get("/api/v1/expert/ping")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/buyer/ping")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isForbidden());

        // EXPERT allowed only on /expert/ping
        mockMvc.perform(get("/api/v1/expert/ping")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role", is("EXPERT")));
        mockMvc.perform(get("/api/v1/farmer/ping")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/buyer/ping")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertToken))
                .andExpect(status().isForbidden());

        // BUYER allowed only on /buyer/ping
        mockMvc.perform(get("/api/v1/buyer/ping")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role", is("BUYER")));
        mockMvc.perform(get("/api/v1/farmer/ping")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyerToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/expert/ping")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyerToken))
                .andExpect(status().isForbidden());
    }

    private String registerAndGetToken(String email, Role role) throws Exception {
        RegisterRequest req = new RegisterRequest(
                "Test " + role.name(),
                email,
                "StrongPass123",
                "9999999999",
                role,
                "Maharashtra",
                "Pune",
                LanguagePreference.EN
        );
        MvcResult res = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        return extractToken(res);
    }

    private String extractToken(MvcResult result) throws Exception {
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.get("accessToken").asText();
    }
}
