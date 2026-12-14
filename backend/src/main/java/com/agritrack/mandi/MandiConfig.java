package com.agritrack.mandi;

import com.github.benmanes.caffeine.cache.Caffeine;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.TimeUnit;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.cache.CacheManager;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.web.client.RestClient;

/**
 * Configures Caffeine caches, RestClient timeouts, and conditional scheduled sync for mandi prices.
 */
@Configuration
public class MandiConfig {

    public static final String CACHE_MANDI_PRICES = "mandiPrices";
    public static final String CACHE_MANDI_FILTERS = "mandiFilters";
    public static final String CACHE_MANDI_TRENDS = "mandiTrends";
    public static final String CACHE_WEATHER_ADVISORIES = "weatherAdvisories";

    @Bean
    public CacheManager cacheManager() {
        CaffeineCacheManager manager = new CaffeineCacheManager();
        manager.setCacheNames(List.of(
                CACHE_MANDI_PRICES,
                CACHE_MANDI_FILTERS,
                CACHE_MANDI_TRENDS,
                CACHE_WEATHER_ADVISORIES
        ));
        manager.setCaffeine(Caffeine.newBuilder()
                .expireAfterWrite(30, TimeUnit.MINUTES)
                .maximumSize(500)
                .recordStats());
        return manager;
    }

    @Bean
    public RestClient mandiRestClient(
            RestClient.Builder builder,
            @Value("${app.mandi.connect-timeout-ms:5000}") int connectTimeoutMs,
            @Value("${app.mandi.read-timeout-ms:10000}") int readTimeoutMs
    ) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofMillis(connectTimeoutMs));
        requestFactory.setReadTimeout(Duration.ofMillis(readTimeoutMs));
        return builder
                .requestFactory(requestFactory)
                .build();
    }

    @Configuration
    @ConditionalOnProperty(name = "app.mandi.sync.enabled", havingValue = "true", matchIfMissing = true)
    @EnableScheduling
    static class MandiSchedulingConfig {
    }
}
