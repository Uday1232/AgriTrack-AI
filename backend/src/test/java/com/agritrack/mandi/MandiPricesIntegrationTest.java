package com.agritrack.mandi;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.comparesEqualTo;
import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.agritrack.auth.LanguagePreference;
import com.agritrack.auth.Role;
import com.agritrack.auth.UserRepository;
import com.agritrack.auth.dto.RegisterRequest;
import com.agritrack.mandi.AgmarknetClient.AgmarknetRecord;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.github.benmanes.caffeine.cache.Cache;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.cache.CacheManager;
import org.springframework.cache.caffeine.CaffeineCache;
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
class MandiPricesIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private MandiPriceRepository mandiPriceRepository;

    @Autowired
    private MandiSeedInitializer mandiSeedInitializer;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CacheManager cacheManager;

    @MockitoSpyBean
    private AgmarknetClient agmarknetClient;

    @BeforeEach
    void resetState() throws Exception {
        userRepository.deleteAll();
        mandiPriceRepository.deleteAll();
        mandiSeedInitializer.run(null);
        cacheManager.getCacheNames().forEach(name -> {
            var c = cacheManager.getCache(name);
            if (c != null) {
                c.clear();
            }
        });
    }

    @Test
    void shouldParseAndUpsertLiveAgmarknetRecordsWithoutDuplicatesAndEvictCache() throws Exception {
        String farmerToken = registerAndGetToken("mandi.farmer@agritrack.test", Role.FARMER);

        String sampleAgmarknetJson = """
                {
                  "records": [
                    {
                      "state": "Maharashtra",
                      "district": "Nashik",
                      "market": "Lasalgaon APMC",
                      "commodity": "Onion",
                      "variety": "Live Red",
                      "grade": "FAQ",
                      "arrival_date": "09/12/2026",
                      "min_price": "2200",
                      "max_price": "2900",
                      "modal_price": "2600"
                    },
                    {
                      "state": "Maharashtra",
                      "district": "Nashik",
                      "market": "Lasalgaon APMC",
                      "commodity": "Onion",
                      "variety": "Invalid",
                      "grade": "FAQ",
                      "arrival_date": "09/12/2026",
                      "min_price": "3000",
                      "max_price": "2500",
                      "modal_price": "2700"
                    }
                  ]
                }
                """;

        List<AgmarknetRecord> parsed = agmarknetClient.parsePayload(sampleAgmarknetJson);
        assertThat(parsed).hasSize(1);
        assertThat(parsed.getFirst().arrivalDate()).isEqualTo(LocalDate.of(2026, 12, 9));

        long initialCount = mandiPriceRepository.count();

        // Warm Caffeine cache with SEED query first
        mockMvc.perform(get("/api/v1/mandi/prices")
                        .param("state", "Maharashtra")
                        .param("commodity", "Onion")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dataSource", is("SEED")));

        CaffeineCache pricesCache = (CaffeineCache) cacheManager.getCache(MandiConfig.CACHE_MANDI_PRICES);
        assertThat(pricesCache).isNotNull();
        Cache<Object, Object> nativeCache = pricesCache.getNativeCache();
        long hitsBefore = nativeCache.stats().hitCount();

        // Second identical query should hit Caffeine cache
        mockMvc.perform(get("/api/v1/mandi/prices")
                        .param("state", "Maharashtra")
                        .param("commodity", "Onion")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk());
        assertThat(nativeCache.stats().hitCount()).isGreaterThan(hitsBefore);

        // First live sync inserts 1 new row and evicts cache
        doReturn(true).when(agmarknetClient).hasApiKey();
        doReturn(parsed).when(agmarknetClient).fetchLivePrices(any(), any(), any());

        mockMvc.perform(post("/api/v1/mandi/sync")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("SYNCED")))
                .andExpect(jsonPath("$.upsertedCount", is(1)))
                .andExpect(jsonPath("$.dataSource", is("LIVE")));

        assertThat(mandiPriceRepository.count()).isEqualTo(initialCount + 1);
        assertThat(nativeCache.estimatedSize()).isZero();

        // Second sync with same natural key but updated modal price must UPSERT (no duplicate row)
        List<AgmarknetRecord> updatedPayload = List.of(new AgmarknetRecord(
                "Maharashtra",
                "Nashik",
                "Lasalgaon APMC",
                "Onion",
                "Live Red",
                "FAQ",
                new BigDecimal("2300.00"),
                new BigDecimal("3100.00"),
                new BigDecimal("2750.00"),
                LocalDate.of(2026, 12, 9)
        ));
        doReturn(updatedPayload).when(agmarknetClient).fetchLivePrices(any(), any(), any());

        mockMvc.perform(post("/api/v1/mandi/sync")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("SYNCED")));

        assertThat(mandiPriceRepository.count()).isEqualTo(initialCount + 1);

        // Query after cache eviction must reflect updated LIVE price
        mockMvc.perform(get("/api/v1/mandi/prices")
                        .param("search", "Live Red")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dataSource", is("LIVE")))
                .andExpect(jsonPath("$.totalElements", is(1)))
                .andExpect(jsonPath("$.prices[0].modalPrice", comparesEqualTo(2750.00)));
    }

    @Test
    void shouldFallbackGracefullyWhenApiKeyMissingOrExternalApiFails() throws Exception {
        String expertToken = registerAndGetToken("mandi.expert@agritrack.test", Role.EXPERT);

        // Missing API key -> graceful fallback status, seed data preserved
        doReturn(false).when(agmarknetClient).hasApiKey();
        mockMvc.perform(post("/api/v1/mandi/sync")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("FALLBACK_NO_API_KEY")))
                .andExpect(jsonPath("$.dataSource", is("SEED")));

        // External timeout -> graceful fallback status, no 500 error
        doReturn(true).when(agmarknetClient).hasApiKey();
        doThrow(new ResourceAccessException("Read timed out"))
                .when(agmarknetClient).fetchLivePrices(any(), any(), any());

        mockMvc.perform(post("/api/v1/mandi/sync")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("FALLBACK_API_ERROR")))
                .andExpect(jsonPath("$.dataSource", is("SEED")));

        mockMvc.perform(get("/api/v1/mandi/prices")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", greaterThan(0)));
    }

    @Test
    void shouldFilterPricesProvideDropdownsAndAggregateTrends() throws Exception {
        String buyerToken = registerAndGetToken("mandi.buyer@agritrack.test", Role.BUYER);

        mockMvc.perform(get("/api/v1/mandi/prices")
                        .param("state", "Maharashtra")
                        .param("commodity", "Onion")
                        .param("page", "0")
                        .param("size", "10")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.prices[0].state", is("Maharashtra")))
                .andExpect(jsonPath("$.prices[0].commodity", is("Onion")))
                .andExpect(jsonPath("$.summary.avgModalPrice", greaterThan(0.0)))
                .andExpect(jsonPath("$.summary.highestMarket.marketName", notNullValue()))
                .andExpect(jsonPath("$.summary.lowestMarket.marketName", notNullValue()))
                .andExpect(jsonPath("$.lastSyncedAt", notNullValue()));

        mockMvc.perform(get("/api/v1/mandi/filters")
                        .param("state", "Maharashtra")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.states", hasItem("Maharashtra")))
                .andExpect(jsonPath("$.districts", hasItem("Nashik")))
                .andExpect(jsonPath("$.commodities", hasItem("Onion")));

        mockMvc.perform(get("/api/v1/mandi/trends")
                        .param("commodity", "Onion")
                        .param("state", "Maharashtra")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.commodity", is("Onion")))
                .andExpect(jsonPath("$.points.length()", greaterThanOrEqualTo(10)))
                .andExpect(jsonPath("$.points[0].avgModalPrice", greaterThan(0.0)));
    }

    @Test
    void shouldRequireAuthAndAllowAllAuthenticatedRoles() throws Exception {
        mockMvc.perform(get("/api/v1/mandi/prices")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/mandi/filters")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/mandi/trends").param("commodity", "Onion")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/mandi/sync")).andExpect(status().isUnauthorized());

        for (Role role : List.of(Role.FARMER, Role.EXPERT, Role.BUYER)) {
            String token = registerAndGetToken("mandi." + role.name().toLowerCase() + "@agritrack.test", role);
            mockMvc.perform(get("/api/v1/mandi/prices")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                    .andExpect(status().isOk());
        }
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
