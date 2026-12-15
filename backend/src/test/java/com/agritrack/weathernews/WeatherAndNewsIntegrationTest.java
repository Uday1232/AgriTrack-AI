package com.agritrack.weathernews;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.agritrack.auth.LanguagePreference;
import com.agritrack.auth.Role;
import com.agritrack.auth.UserRepository;
import com.agritrack.auth.dto.RegisterRequest;
import com.agritrack.news.AgriNewsCategory;
import com.agritrack.news.AgriNewsRepository;
import com.agritrack.news.AgriNewsTargetRole;
import com.agritrack.news.PibRssClient;
import com.agritrack.news.PibRssClient.FeedFetchResult;
import com.agritrack.news.PibRssClient.ParsedRssItem;
import com.agritrack.news.dto.CreateExpertAdvisoryRequest;
import com.agritrack.weather.OpenMeteoClient;
import com.agritrack.weather.OpenMeteoClient.CurrentBlock;
import com.agritrack.weather.OpenMeteoClient.DailyBlock;
import com.agritrack.weather.OpenMeteoClient.HourlyBlock;
import com.agritrack.weather.OpenMeteoClient.OpenMeteoPayload;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.cache.CacheManager;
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
class WeatherAndNewsIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AgriNewsRepository agriNewsRepository;

    @Autowired
    private CacheManager cacheManager;

    @MockitoSpyBean
    private OpenMeteoClient openMeteoClient;

    @MockitoSpyBean
    private PibRssClient pibRssClient;

    @BeforeEach
    void resetState() {
        var addedNews = agriNewsRepository.findAll().stream()
                .filter(item -> item.getExternalUrl() != null || item.getAuthorUserId() != null)
                .toList();
        agriNewsRepository.deleteAll(addedNews);
        userRepository.deleteAll();
        var weatherCache = cacheManager.getCache("weatherAdvisories");
        if (weatherCache != null) {
            weatherCache.clear();
        }
    }

    @Test
    void shouldComputeSprayVerdictsCacheForecastsAndFallBackOnTimeout() throws Exception {
        String farmerToken = registerAndGetToken("wx.farmer@agritrack.test", Role.FARMER, "Maharashtra", "Nashik");

        // Districts seeded by V10
        mockMvc.perform(get("/api/v1/weather/districts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()", greaterThanOrEqualTo(40)))
                .andExpect(jsonPath("$[*].district", hasItem("Nashik")));

        // Rainy/windy Open-Meteo response -> AVOID + Caffeine cache hit on repeated call
        OpenMeteoPayload avoidPayload = samplePayload(29.0, 82, 22.5, 70);
        doReturn(avoidPayload)
                .when(openMeteoClient)
                .fetchForecast(new BigDecimal("20.005900"), new BigDecimal("73.790000"));

        mockMvc.perform(get("/api/v1/weather/advisory")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.district", is("Nashik")))
                .andExpect(jsonPath("$.dataSource", is("LIVE_OPEN_METEO")))
                .andExpect(jsonPath("$.sprayVerdict", is("AVOID")))
                .andExpect(jsonPath("$.hourlyForecast", hasSize(3)))
                .andExpect(jsonPath("$.dailyForecast", hasSize(2)));

        // Second request for same district hits Caffeine cache without calling OpenMeteoClient again
        mockMvc.perform(get("/api/v1/weather/advisory")
                        .param("state", "Maharashtra")
                        .param("district", "Nashik")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sprayVerdict", is("AVOID")));

        verify(openMeteoClient, times(1))
                .fetchForecast(new BigDecimal("20.005900"), new BigDecimal("73.790000"));

        // Optimal weather for Pune
        OpenMeteoPayload optimalPayload = samplePayload(25.5, 55, 6.0, 5);
        doReturn(optimalPayload)
                .when(openMeteoClient)
                .fetchForecast(new BigDecimal("18.520400"), new BigDecimal("73.856700"));

        mockMvc.perform(get("/api/v1/weather/advisory")
                        .param("state", "Maharashtra")
                        .param("district", "Pune")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sprayVerdict", is("OPTIMAL")));

        // Timeout fallback for Ludhiana -> graceful 200 FALLBACK
        doThrow(new ResourceAccessException("Read timed out"))
                .when(openMeteoClient)
                .fetchForecast(new BigDecimal("30.901000"), new BigDecimal("75.857300"));

        mockMvc.perform(get("/api/v1/weather/advisory")
                        .param("state", "Punjab")
                        .param("district", "Ludhiana")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dataSource", is("FALLBACK")))
                .andExpect(jsonPath("$.hourlyForecast", hasSize(48)))
                .andExpect(jsonPath("$.dailyForecast", hasSize(5)));
    }

    @Test
    void shouldParsePibRssWithXxeGuardDeduplicateAndFilterByRoleAndCategory() throws Exception {
        String farmerToken = registerAndGetToken("news.farmer@agritrack.test", Role.FARMER, "Maharashtra", "Nashik");

        String sampleRss = """
                <?xml version="1.0" encoding="UTF-8" ?>
                <rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
                  <channel>
                    <title>PIB Agriculture</title>
                    <item>
                      <title>Union Cabinet Approves Higher Kharif MSP</title>
                      <link>https://pib.gov.in/PressReleasePage.aspx?PRID=999001</link>
                      <description><![CDATA[<p>Support prices raised for soybean and paddy farmers.</p>]]></description>
                      <content:encoded><![CDATA[<p>Support prices raised for soybean and paddy farmers across major kharif producing districts.</p><p>Agencies will open decentralized procurement centers with faster Aadhaar-linked DBT settlement.</p>]]></content:encoded>
                      <pubDate>Mon, 14 Dec 2026 09:00:00 GMT</pubDate>
                    </item>
                  </channel>
                </rss>
                """;
        List<ParsedRssItem> parsedItems = pibRssClient.parseRssXml(sampleRss);
        assertThat(parsedItems).hasSize(1);
        assertThat(parsedItems.getFirst().category()).isEqualTo(AgriNewsCategory.POLICY_MSP);
        assertThat(parsedItems.getFirst().contentEn()).contains("\n\n");
        assertThat(parsedItems.getFirst().readTimeMinutes()).isGreaterThanOrEqualTo(1);

        // XXE protection: DOCTYPE declaration must be rejected safely
        String xxePayload = """
                <?xml version="1.0"?>
                <!DOCTYPE foo [ <!ENTITY xxe SYSTEM "file:///etc/passwd"> ]>
                <rss><channel><item><title>&xxe;</title></item></channel></rss>
                """;
        assertThatThrownBy(() -> pibRssClient.parseRssXml(xxePayload))
                .isInstanceOf(IllegalStateException.class);

        // Partial multi-source RSS aggregation: one feed times out, another succeeds -> externalFeedReachable=true
        doAnswer(invocation -> {
            String url = invocation.getArgument(0, String.class);
            if (url != null && url.contains("Regid=3")) {
                return sampleRss;
            }
            throw new ResourceAccessException("Feed timed out");
        }).when(pibRssClient).fetchFeedXml(anyString());

        FeedFetchResult partialResult = pibRssClient.fetchAllFeeds();
        assertThat(partialResult.anyFeedSucceeded()).isTrue();
        assertThat(partialResult.items()).hasSize(1);

        // Deduplicated multi-feed sync via mocked fetchAllFeeds
        List<ParsedRssItem> stubbedFeed = List.of(
                new ParsedRssItem(
                        "New eNAM Mandi Integration Wave",
                        null,
                        "50 APMC markets added for inter-state bidding.",
                        null,
                        "50 APMC markets added for inter-state bidding.\n\nDirect assaying labs will support transparent online quotes.",
                        null,
                        2,
                        "PIB Agriculture",
                        "https://pib.gov.in/PressReleasePage.aspx?PRID=999002",
                        AgriNewsCategory.MARKET_TRADE,
                        AgriNewsTargetRole.ALL,
                        Instant.now()
                )
        );
        doReturn(new FeedFetchResult(stubbedFeed, true)).when(pibRssClient).fetchAllFeeds();

        mockMvc.perform(post("/api/v1/news/sync")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.insertedCount", is(1)))
                .andExpect(jsonPath("$.status", is("SYNCED")))
                .andExpect(jsonPath("$.externalFeedReachable", is(true)));

        mockMvc.perform(post("/api/v1/news/sync")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.insertedCount", is(0)))
                .andExpect(jsonPath("$.externalFeedReachable", is(true)));

        mockMvc.perform(get("/api/v1/news")
                        .param("category", "MARKET_TRADE")
                        .param("search", "eNAM")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].titleEn", is("New eNAM Mandi Integration Wave")))
                .andExpect(jsonPath("$[0].readTimeMinutes", is(2)))
                .andExpect(jsonPath("$[0].contentEn", notNullValue()));

        // Seeded rich V12 articles load with full content & takeaways
        mockMvc.perform(get("/api/v1/news")
                        .param("search", "Lasalgaon")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].contentEn", notNullValue()))
                .andExpect(jsonPath("$[0].keyTakeawaysEn", notNullValue()))
                .andExpect(jsonPath("$[0].keyTakeawaysMr", notNullValue()));
    }

    @Test
    void shouldAllowExpertToPublishAdvisoryAndEnforceRbacAndAuth() throws Exception {
        String expertToken = registerAndGetToken("news.expert@agritrack.test", Role.EXPERT, "Maharashtra", "Pune");
        String farmerToken = registerAndGetToken("news.farmer2@agritrack.test", Role.FARMER, "Maharashtra", "Nashik");
        String buyerToken = registerAndGetToken("news.buyer@agritrack.test", Role.BUYER, "Maharashtra", "Mumbai");

        CreateExpertAdvisoryRequest advisoryReq = new CreateExpertAdvisoryRequest(
                "Avoid Evening Spraying During Nashik Fog",
                "नाशिकमधील धुक्यात संध्याकाळी फवारणी टाळा",
                "Maintain dry leaf surfaces to curb early blight spread in tomato and onion.",
                "टोमॅटो व कांद्यावरील करपा रोखण्यासाठी पाने कोरडी ठेवा.",
                AgriNewsCategory.AGRONOMY_PEST,
                AgriNewsTargetRole.FARMER
        );

        mockMvc.perform(post("/api/v1/expert/news")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + expertToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(advisoryReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.expertAdvisory", is(true)))
                .andExpect(jsonPath("$.targetRole", is("FARMER")));

        mockMvc.perform(get("/api/v1/news")
                        .param("search", "Nashik Fog")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].expertAdvisory", is(true)));

        // FARMER and BUYER get 403 on POST /api/v1/expert/news; unauthenticated gets 401
        mockMvc.perform(post("/api/v1/expert/news")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + farmerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(advisoryReq)))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/expert/news")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(advisoryReq)))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/weather/advisory"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/news"))
                .andExpect(status().isUnauthorized());
    }

    private OpenMeteoPayload samplePayload(double tempC, int humidity, double windKmh, int rainProb) {
        LocalDateTime base = LocalDateTime.now().withMinute(0).withSecond(0).withNano(0);
        LocalDate today = LocalDate.now();
        return new OpenMeteoPayload(
                new CurrentBlock(tempC, humidity, windKmh, rainProb),
                new HourlyBlock(
                        List.of(base.toString(), base.plusHours(1).toString(), base.plusHours(2).toString()),
                        List.of(tempC, tempC - 1.0, tempC - 2.0),
                        List.of(humidity, humidity - 5, humidity - 10),
                        List.of(rainProb, 10, 5),
                        List.of(windKmh, 8.0, 6.0)
                ),
                new DailyBlock(
                        List.of(today.toString(), today.plusDays(1).toString()),
                        List.of(32.0, 31.0),
                        List.of(19.0, 18.5),
                        List.of(rainProb, 15),
                        List.of(windKmh, 10.0)
                )
        );
    }

    private String registerAndGetToken(
            String email,
            Role role,
            String state,
            String district
    ) throws Exception {
        RegisterRequest req = new RegisterRequest(
                "Test User", email, "StrongPass123", "9999999999",
                role, state, district, LanguagePreference.EN
        );
        MvcResult res = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }
}
