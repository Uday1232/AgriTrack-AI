package com.agritrack.weather;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.math.BigDecimal;
import java.time.Duration;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Fetches current, 48-hour hourly, and 5-day daily forecasts from Open-Meteo.
 */
@Component
public class OpenMeteoClient {

    private final RestClient restClient;
    private final String baseUrl;

    public OpenMeteoClient(
            RestClient.Builder builder,
            @Value("${app.weather.base-url:https://api.open-meteo.com/v1/forecast}") String baseUrl,
            @Value("${app.weather.connect-timeout-ms:5000}") int connectTimeoutMs,
            @Value("${app.weather.read-timeout-ms:10000}") int readTimeoutMs
    ) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofMillis(connectTimeoutMs));
        requestFactory.setReadTimeout(Duration.ofMillis(readTimeoutMs));
        this.restClient = builder.clone().requestFactory(requestFactory).build();
        this.baseUrl = baseUrl;
    }

    public OpenMeteoPayload fetchForecast(BigDecimal latitude, BigDecimal longitude) {
        String uri = UriComponentsBuilder.fromUriString(baseUrl)
                .queryParam("latitude", latitude.toPlainString())
                .queryParam("longitude", longitude.toPlainString())
                .queryParam("current", "temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation_probability")
                .queryParam("hourly", "temperature_2m,relative_humidity_2m,precipitation_probability,wind_speed_10m")
                .queryParam("daily", "temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max")
                .queryParam("forecast_days", 5)
                .queryParam("timezone", "Asia/Kolkata")
                .build()
                .encode()
                .toUriString();

        OpenMeteoPayload payload = restClient.get()
                .uri(uri)
                .retrieve()
                .body(OpenMeteoPayload.class);

        if (payload == null || payload.current() == null) {
            throw new IllegalStateException("Open-Meteo returned empty forecast payload.");
        }
        return payload;
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record OpenMeteoPayload(
            CurrentBlock current,
            HourlyBlock hourly,
            DailyBlock daily
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record CurrentBlock(
            @JsonProperty("temperature_2m") Double temperature2m,
            @JsonProperty("relative_humidity_2m") Integer relativeHumidity2m,
            @JsonProperty("wind_speed_10m") Double windSpeed10m,
            @JsonProperty("precipitation_probability") Integer precipitationProbability
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record HourlyBlock(
            List<String> time,
            @JsonProperty("temperature_2m") List<Double> temperature2m,
            @JsonProperty("relative_humidity_2m") List<Integer> relativeHumidity2m,
            @JsonProperty("precipitation_probability") List<Integer> precipitationProbability,
            @JsonProperty("wind_speed_10m") List<Double> windSpeed10m
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record DailyBlock(
            List<String> time,
            @JsonProperty("temperature_2m_max") List<Double> temperature2mMax,
            @JsonProperty("temperature_2m_min") List<Double> temperature2mMin,
            @JsonProperty("precipitation_probability_max") List<Integer> precipitationProbabilityMax,
            @JsonProperty("wind_speed_10m_max") List<Double> windSpeed10mMax
    ) {
    }
}
