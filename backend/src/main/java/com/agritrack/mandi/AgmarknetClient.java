package com.agritrack.mandi;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Fetches and validates live mandi prices from the data.gov.in Agmarknet API.
 */
@Component
public class AgmarknetClient {

    private static final Logger log = LoggerFactory.getLogger(AgmarknetClient.class);
    private static final DateTimeFormatter AGMARKNET_DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String baseUrl;
    private final int defaultLimit;

    public AgmarknetClient(
            RestClient mandiRestClient,
            ObjectMapper objectMapper,
            @Value("${app.mandi.api-key:}") String apiKey,
            @Value("${app.mandi.base-url:https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070}") String baseUrl,
            @Value("${app.mandi.sync.fetch-limit:200}") int defaultLimit
    ) {
        this.restClient = mandiRestClient;
        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.baseUrl = baseUrl;
        this.defaultLimit = defaultLimit;
    }

    public boolean hasApiKey() {
        return !apiKey.isBlank();
    }

    public List<AgmarknetRecord> fetchLivePrices(String state, String commodity, Integer limit) {
        if (!hasApiKey()) {
            return List.of();
        }

        UriComponentsBuilder uriBuilder = UriComponentsBuilder.fromUriString(baseUrl)
                .queryParam("api-key", apiKey)
                .queryParam("format", "json")
                .queryParam("limit", limit != null && limit > 0 ? limit : defaultLimit);

        if (state != null && !state.isBlank()) {
            uriBuilder.queryParam("filters[state]", state.trim());
        }
        if (commodity != null && !commodity.isBlank()) {
            uriBuilder.queryParam("filters[commodity]", commodity.trim());
        }

        String rawJson = restClient.get()
                .uri(uriBuilder.build().encode().toUri())
                .retrieve()
                .body(String.class);

        return parsePayload(rawJson);
    }

    public List<AgmarknetRecord> parsePayload(String rawJson) {
        if (rawJson == null || rawJson.isBlank()) {
            return List.of();
        }
        try {
            AgmarknetApiResponse response = objectMapper.readValue(rawJson, AgmarknetApiResponse.class);
            if (response == null || response.records() == null) {
                return List.of();
            }
            List<AgmarknetRecord> validRecords = new ArrayList<>();
            int skipped = 0;
            for (AgmarknetRawRecord raw : response.records()) {
                AgmarknetRecord validated = validateAndNormalize(raw);
                if (validated != null) {
                    validRecords.add(validated);
                } else {
                    skipped++;
                }
            }
            if (skipped > 0) {
                log.debug("Skipped {} invalid Agmarknet records during parsing", skipped);
            }
            return validRecords;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to parse Agmarknet JSON payload", ex);
        }
    }

    private AgmarknetRecord validateAndNormalize(AgmarknetRawRecord raw) {
        if (raw == null) {
            return null;
        }
        String state = trimToNull(raw.state());
        String district = trimToNull(raw.district());
        String market = trimToNull(raw.market());
        String commodity = trimToNull(raw.commodity());
        if (state == null || district == null || market == null || commodity == null) {
            return null;
        }

        BigDecimal minPrice = parsePrice(raw.minPrice());
        BigDecimal maxPrice = parsePrice(raw.maxPrice());
        BigDecimal modalPrice = parsePrice(raw.modalPrice());
        if (minPrice == null || maxPrice == null || modalPrice == null) {
            return null;
        }
        if (minPrice.compareTo(BigDecimal.ZERO) < 0
                || minPrice.compareTo(modalPrice) > 0
                || modalPrice.compareTo(maxPrice) > 0) {
            return null;
        }

        LocalDate arrivalDate = parseDate(raw.arrivalDate());
        if (arrivalDate == null) {
            return null;
        }

        return new AgmarknetRecord(
                truncate(state, 80),
                truncate(district, 80),
                truncate(market, 150),
                truncate(commodity, 100),
                truncate(trimToNull(raw.variety()), 100),
                truncate(trimToNull(raw.grade()), 50),
                minPrice,
                maxPrice,
                modalPrice,
                arrivalDate
        );
    }

    private BigDecimal parsePrice(String rawValue) {
        String trimmed = trimToNull(rawValue);
        if (trimmed == null) {
            return null;
        }
        try {
            return new BigDecimal(trimmed).setScale(2, RoundingMode.HALF_UP);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private LocalDate parseDate(String rawDate) {
        String trimmed = trimToNull(rawDate);
        if (trimmed == null) {
            return null;
        }
        try {
            return LocalDate.parse(trimmed, AGMARKNET_DATE_FMT);
        } catch (DateTimeParseException ex) {
            try {
                return LocalDate.parse(trimmed);
            } catch (DateTimeParseException ignored) {
                return null;
            }
        }
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String truncate(String value, int maxLength) {
        if (value == null || value.length() <= maxLength) {
            return value;
        }
        return value.substring(0, maxLength);
    }

    public record AgmarknetRecord(
            String state,
            String district,
            String marketName,
            String commodity,
            String variety,
            String grade,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            BigDecimal modalPrice,
            LocalDate arrivalDate
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record AgmarknetApiResponse(List<AgmarknetRawRecord> records) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record AgmarknetRawRecord(
            String state,
            String district,
            String market,
            String commodity,
            String variety,
            String grade,
            @JsonProperty("arrival_date") String arrivalDate,
            @JsonProperty("min_price") String minPrice,
            @JsonProperty("max_price") String maxPrice,
            @JsonProperty("modal_price") String modalPrice
    ) {
    }
}
